import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { Notify } from "quasar";
import {
  rollTargetOf,
  type BridgeMessage,
  type BridgeRepository,
  type DiceGroup,
  type DiceResult,
  type RollTarget
} from "@/model/bridge";
import type { CharacterState } from "@/model/character";
import { buildCharacterView } from "@/model/characterView";
import {
  EVENT_ROLL,
  applyAttributeDamage,
  keptOnPush,
  pushNotation,
  rollNotation,
  type ArtifactDie,
  type RollArtifact
} from "@/model/roll";
import { armorRollNotation } from "@/model/armor";
import { resourceRollNotation } from "@/model/consumables";
import {
  evaluateArmor,
  evaluateCheck,
  evaluateConsumable,
  evaluateEvent,
  type RollEvaluation
} from "@/model/rollEvaluation";
import { applyCharacterAction } from "@/stores/characterActions";
import { useCatalogStore } from "@/stores/catalog";
import { useCharacterStore } from "@/stores/character";
import { useCharactersStore } from "@/stores/characters";

/** Repositories kommen aus dem Boot — der Store kennt keine Infrastruktur. */
export interface BridgeDependencies {
  bridge: BridgeRepository;
}

/** Dice+ bricht selbst nach 20 s ab; die App wartet etwas länger. */
const ROLL_TIMEOUT_MS = 30_000;

/** Sammelt schnelle Änderungen, bevor der Charakter gepusht wird. */
const PUSH_DELAY_MS = 300;

/** Standard-Relay; muss zu `DEFAULT_RELAY_URL` in `src-tauri/src/bridge.rs` passen. */
const DEFAULT_RELAY_URL = "wss://owlbear.flaschengeist.dev/bridge/relay";

/** Laufender Wurf der Extension; die App wertet ihn aus. */
interface RollContext {
  requestId: string;
  kind: "check" | "armor" | "consumable" | "event";
  params: Record<string, unknown>;
  target: RollTarget;
  pushCount: number;
  lastFailures: number;
  appliedFailures: number;
  /** Beim Strapazieren behaltene Würfel (1en und Erfolge). */
  kept: DiceGroup[];
  /** Aktueller Würfelpool (behaltene + zuletzt gewürfelte). */
  lastPool: DiceGroup[];
  lastEvaluation?: RollEvaluation;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const num = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";

const optionalStr = (value: unknown): string | undefined =>
  typeof value === "string" && value ? value : undefined;

const artifactParams = (value: unknown): RollArtifact[] => {
  if (!Array.isArray(value)) return [];
  const sides: ArtifactDie[] = [8, 10, 12];
  const result: RollArtifact[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const die = sides.find(side => side === entry.sides);
    if (die) result.push({ sides: die, dice: Math.max(0, num(entry.dice)) });
  }
  return result;
};

export const useBridgeStore = defineStore("bridge", () => {
  const catalog = useCatalogStore();
  const character = useCharacterStore();
  const characters = useCharactersStore();

  const connected = ref(false);
  const last = ref<BridgeMessage | null>(null);
  const error = ref("");
  /** Kopplungscode für die Extension (in den Einstellungen sichtbar). */
  const pairingCode = ref("");
  /** WSS-Relay-Adresse der Bridge (leer = nur lokal). */
  const relayUrl = ref("");
  /** Zuletzt gewählte Wurfauswertung aus der Extension (Anzeige/Diagnose). */
  const lastEvaluation = ref<RollEvaluation | null>(null);
  /** Zuletzt gewähltes Wurfziel; gilt für alle Dialoge dieser Sitzung. */
  const target = ref<RollTarget>("everyone");

  let deps: BridgeDependencies | null = null;
  const pending = new Map<string, (message: BridgeMessage) => void>();
  const byRollId = new Map<string, RollContext>();
  const byRequestId = new Map<string, RollContext>();

  /** Revisionszähler; steigt mit jedem Push, damit die Extension Stale erkennt. */
  let rev = 0;
  let pushTimer: ReturnType<typeof setTimeout> | undefined;

  /** Charakterzustand ohne Bild (das Bild verlässt die App nie). */
  const snapshot = (): CharacterState => {
    const state = JSON.parse(JSON.stringify(character.$state)) as Record<
      string,
      unknown
    >;
    delete state.picture;
    return state as unknown as CharacterState;
  };

  const pushCharacter = async () => {
    if (!deps || !connected.value) return;
    // Liste immer mitschicken, damit die Extension auf einen anderen Charakter
    // wechseln kann.
    await deps.bridge.send({
      type: "characters",
      items: characters.items.map(entry => ({
        id: entry.id,
        name: characters.displayName(entry)
      })),
      currentId: characters.currentId
    });
    const characterId = characters.currentId;
    if (!characterId) {
      await deps.bridge.send({ type: "character-clear" });
      return;
    }
    rev += 1;
    await deps.bridge.send({
      type: "character",
      characterId,
      rev,
      view: buildCharacterView(snapshot(), catalog.ruleset)
    });
  };

  const pushRuleset = async () => {
    if (!deps || !connected.value) return;
    await deps.bridge.send({ type: "ruleset", ruleset: catalog.ruleset });
  };

  const schedulePush = () => {
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => void pushCharacter(), PUSH_DELAY_MS);
  };

  const sendEvaluation = (
    requestId: string,
    evaluation: RollEvaluation | null,
    message = ""
  ) => {
    void deps?.bridge.send({
      type: "roll-evaluation",
      requestId,
      evaluation,
      error: message
    });
  };

  // --- Wurfaufträge der Extension ----------------------------------------

  /** Baut Notation + Label aus den Parametern und stößt den Wurf an. */
  const requestRoll = async (message: BridgeMessage) => {
    if (!deps) return;
    const requestId = str(message.requestId);
    const kind = str(message.kind);
    const params = isRecord(message.params) ? message.params : {};
    const rollTarget = rollTargetOf(message.target);
    if (!requestId) return;

    let notation = "";
    let label = "Wurf";
    let attributeDice = 0;

    if (kind === "check") {
      attributeDice = Math.max(0, num(params.attributeDice));
      const skillDice = num(params.skillDice);
      const free = params.free === true;
      notation = rollNotation({
        attributeDice,
        attribute: str(params.attribute) || "Attribut",
        skillDice,
        skill:
          optionalStr(params.skill) ??
          (free && skillDice > 0 ? "Fertigkeit" : undefined),
        weaponDice: num(params.weaponDice),
        weapon: optionalStr(params.weapon),
        artifacts: artifactParams(params.artifacts)
      });
      label = str(params.label) || (free ? "Freier Wurf" : "Wurf");
    } else if (kind === "armor") {
      const ids = Array.isArray(params.armorIds)
        ? params.armorIds.map(String)
        : [];
      const entries = character.characterGear.armor.filter(row =>
        ids.includes(row.id)
      );
      notation = armorRollNotation(
        entries.map(row => row.data),
        character.naturalArmor
      );
      label = "Rüstungswurf";
    } else if (kind === "consumable") {
      const entry = character.characterGear.consumables.find(
        row => row.id === str(params.refId)
      );
      if (!entry?.data.die) {
        sendEvaluation(requestId, null, "Kein Ressourcenwürfel.");
        return;
      }
      notation = resourceRollNotation(entry.data.name, entry.data.die);
      label = entry.data.name;
    } else if (kind === "event") {
      notation = EVENT_ROLL.notation;
      label = EVENT_ROLL.label;
    } else {
      sendEvaluation(requestId, null, "Unbekannter Wurf.");
      return;
    }

    if (!notation) {
      sendEvaluation(requestId, null, "Keine Würfel im Wurf.");
      return;
    }

    const context: RollContext = {
      requestId,
      kind: kind as RollContext["kind"],
      params,
      target: rollTarget,
      pushCount: 0,
      lastFailures: 0,
      appliedFailures: 0,
      kept: [],
      lastPool: []
    };
    try {
      const id = await deps.bridge.roll(notation, label, rollTarget);
      byRollId.set(id, context);
      byRequestId.set(requestId, context);
    } catch (cause) {
      sendEvaluation(requestId, null, String(cause));
    }
  };

  /** Nur Verbrauchsgüter werden sofort angewendet (wie in der App). */
  const applyEvaluation = (evaluation: RollEvaluation) => {
    if (evaluation.kind === "consumable") {
      character.useConsumableRoll(evaluation.refId, evaluation.value);
    }
  };

  const evaluationText = (evaluation: RollEvaluation): string => {
    switch (evaluation.kind) {
      case "check":
        return `${evaluation.label}: ${evaluation.successes} Erfolge, ${evaluation.failures} Einsen`;
      case "armor":
        return `Rüstungswurf: ${evaluation.absorbed} absorbiert, ${evaluation.damage} Schaden`;
      case "consumable":
        return `${evaluation.dieBefore ?? "–"} → ${evaluation.dieAfter ?? "aufgebraucht"} (${evaluation.value})`;
      case "event":
        return `${evaluation.label}: ${evaluation.value}`;
    }
  };

  /** Wertet das Ergebnis eines Extension-Wurfs aus und antwortet. */
  const evaluateResult = (context: RollContext, message: BridgeMessage) => {
    const result = message.result as { result?: DiceResult } | undefined;
    const diceResult = result?.result;
    if (!diceResult) {
      sendEvaluation(context.requestId, null, "Kein Ergebnis erhalten.");
      return;
    }

    let evaluation: RollEvaluation;
    if (context.kind === "check") {
      const pool = [...context.kept, ...diceResult.groups];
      context.lastPool = pool;
      // Hausregel: Strapazieren ist immer möglich (WP-Grenze bleibt).
      const canPush =
        context.pushCount === 0 ||
        (character.kin === "Zwerge" && character.willpower > 0);
      evaluation = evaluateCheck(
        { ...diceResult, groups: pool },
        {
          label:
            str(context.params.label) ||
            (context.params.free === true ? "Freier Wurf" : "Wurf"),
          attribute: str(context.params.attribute) || "Attribut",
          appliedFailures: context.appliedFailures,
          canPush,
          pushLabel:
            context.pushCount === 0
              ? "Strapazieren"
              : "Erneut strapazieren (1 WP)",
          pushCount: context.pushCount
        }
      );
      context.lastFailures = evaluation.failures;
    } else if (context.kind === "armor") {
      const ids = Array.isArray(context.params.armorIds)
        ? context.params.armorIds.map(String)
        : [];
      const entries = character.characterGear.armor
        .filter(row => ids.includes(row.id))
        .map(row => ({ id: row.id, armor: row.data }));
      evaluation = evaluateArmor(
        diceResult,
        entries,
        num(context.params.damage)
      );
    } else if (context.kind === "consumable") {
      const refId = str(context.params.refId);
      const entry = character.characterGear.consumables.find(
        row => row.id === refId
      );
      evaluation = evaluateConsumable(
        diceResult,
        refId,
        entry?.data.die ?? null
      );
    } else {
      evaluation = evaluateEvent(diceResult);
    }

    context.lastEvaluation = evaluation;
    applyEvaluation(evaluation);
    lastEvaluation.value = evaluation;
    Notify.create({ message: evaluationText(evaluation), color: "primary" });
    sendEvaluation(context.requestId, evaluation);
  };

  /** Strapazieren: neue 1en verrechnen, nur den Rest neu würfeln und die
   *  Erfolge addieren (Hausregel: 1en und Erfolge bleiben stehen). */
  const pushRoll = async (message: BridgeMessage) => {
    if (!deps) return;
    const requestId = str(message.requestId);
    const context = byRequestId.get(requestId);
    if (!context || context.kind !== "check") return;

    if (context.pushCount > 0) character.spendWillpower(1);
    const newFailures = Math.max(
      0,
      context.lastFailures - context.appliedFailures
    );
    if (newFailures > 0) {
      const attribute = character.attributes[str(context.params.attribute)];
      if (attribute) applyAttributeDamage(attribute, newFailures);
      character.gainWillpower(newFailures);
    }
    context.appliedFailures = context.lastFailures;
    context.kept = keptOnPush(context.lastPool);
    context.pushCount += 1;

    const notation = pushNotation(context.lastPool);
    if (!notation) {
      if (context.lastEvaluation)
        sendEvaluation(requestId, context.lastEvaluation);
      else sendEvaluation(requestId, null, "Keine Würfel zum Strapazieren.");
      return;
    }
    try {
      const id = await deps.bridge.roll(
        notation,
        str(context.params.label) ||
          (context.params.free === true ? "Freier Wurf" : "Wurf"),
        context.target
      );
      byRollId.set(id, context);
    } catch (cause) {
      sendEvaluation(requestId, null, String(cause));
    }
  };

  /** Bestätigte Rüstungsfolgen der Extension anwenden (wie die App). */
  const applyRoll = (message: BridgeMessage) => {
    const context = byRequestId.get(str(message.requestId));
    if (!context || context.kind !== "armor") return;
    const payload = isRecord(message.payload) ? message.payload : {};
    const apply = str(message.apply);

    if (apply === "armor-damage") {
      const evaluation = context.lastEvaluation;
      const strength = character.attributes["Stärke"];
      if (evaluation?.kind === "armor" && strength && evaluation.damage > 0) {
        applyAttributeDamage(strength, evaluation.damage);
      }
    } else if (apply === "armor-degradation") {
      const rows = Array.isArray(payload.rows) ? payload.rows : [];
      for (const row of rows) {
        if (!isRecord(row)) continue;
        const id = str(row.id);
        const value = Math.max(0, Math.trunc(num(row.value)));
        if (id && value > 0) character.degradeArmor(id, value);
      }
    } else if (apply === "armor-destroy" && payload.remove === true) {
      const ids = Array.isArray(payload.ids) ? payload.ids.map(String) : [];
      for (const id of ids) {
        const entry = character.characterGear.armor.find(row => row.id === id);
        if (entry) character.clearArmor(entry.data.part);
      }
    }
  };

  const init = (dependencies: BridgeDependencies) => {
    deps = dependencies;
    void deps.bridge
      .status()
      .then(value => (connected.value = value))
      .catch(() => (connected.value = false));
    void deps.bridge
      .token()
      .then(value => (pairingCode.value = value))
      .catch(() => (pairingCode.value = ""));
    void deps.bridge
      .relayUrl()
      .then(value => (relayUrl.value = value?.trim() || DEFAULT_RELAY_URL))
      .catch(() => (relayUrl.value = DEFAULT_RELAY_URL));
    void deps.bridge
      .listen(
        message => {
          console.log("[bridge] Nachricht", message.type, message.id, message);
          last.value = message;
          if (message.type === "character-action") {
            const accepted = applyCharacterAction(
              character,
              typeof message.action === "string" ? message.action : "",
              message.args
            );
            if (!accepted) {
              console.warn("[bridge] Aktion abgelehnt", message.action);
            }
            return;
          }
          if (message.type === "open-character") {
            // Nur einen bekannten Charakter öffnen; ein unbekannter würde über
            // `ensure` sonst einen leeren Bogen anlegen.
            const id =
              typeof message.characterId === "string"
                ? message.characterId
                : "";
            if (
              id &&
              id !== characters.currentId &&
              characters.items.some(entry => entry.id === id)
            ) {
              void characters.open(id);
            }
            return;
          }
          if (message.type === "roll-request") {
            void requestRoll(message);
            return;
          }
          if (message.type === "roll-push") {
            void pushRoll(message);
            return;
          }
          if (message.type === "roll-apply") {
            applyRoll(message);
            return;
          }
          const context = message.id ? byRollId.get(message.id) : undefined;
          if (context && message.id) {
            byRollId.delete(message.id);
            if (message.type === "roll-result") {
              evaluateResult(context, message);
            } else {
              sendEvaluation(
                context.requestId,
                null,
                typeof message.message === "string"
                  ? message.message
                  : "Der Wurf ist fehlgeschlagen."
              );
            }
            return;
          }
          const resolve = message.id ? pending.get(message.id) : undefined;
          if (resolve && message.id) {
            pending.delete(message.id);
            resolve(message);
          }
        },
        value => {
          console.log("[bridge] Status", value);
          connected.value = value;
          if (value) {
            void pushRuleset();
            void pushCharacter();
          }
        }
      )
      .catch(cause => (error.value = `Bridge-Listener: ${String(cause)}`));

    // Jede Charakteränderung entprellt an die Extension spiegeln.
    character.$subscribe(() => schedulePush(), { deep: true, flush: "sync" });
    // Charakterwechsel (öffnen/schließen) sofort spiegeln.
    watch(
      () => characters.currentId,
      () => schedulePush()
    );
    // Liste bei Anlegen/Löschen erneut spiegeln.
    watch(
      () => characters.items,
      () => schedulePush(),
      { deep: true }
    );
  };

  /**
   * Schickt einen Würfelauftrag an die Extension und wartet auf ihr Ergebnis.
   * Fehler landen in `error`, die Rückgabe ist dann `null`.
   */
  const roll = async (
    notation: string,
    label: string,
    rollTarget: RollTarget = "everyone"
  ): Promise<BridgeMessage | null> => {
    if (!deps) {
      error.value = "Bridge nicht initialisiert.";
      return null;
    }
    if (!connected.value) {
      error.value = "Owlbear-Extension nicht verbunden.";
      return null;
    }
    try {
      const id = await deps.bridge.roll(notation, label, rollTarget);
      console.log("[bridge] Wurf gesendet", id, notation, label, rollTarget);
      error.value = "";
      return await new Promise<BridgeMessage | null>(resolve => {
        const timer = setTimeout(() => {
          console.warn("[bridge] Timeout für Wurf", id);
          pending.delete(id);
          error.value = "Die Extension hat nicht geantwortet.";
          resolve(null);
        }, ROLL_TIMEOUT_MS);
        pending.set(id, message => {
          clearTimeout(timer);
          if (message.type === "roll-error") {
            console.warn("[bridge] Wurffehler", message);
            error.value =
              typeof message.message === "string"
                ? message.message
                : "Der Wurf ist fehlgeschlagen.";
            resolve(null);
          } else {
            console.log("[bridge] Ergebnis für Wurf", id, message);
            resolve(message);
          }
        });
      });
    } catch (cause) {
      console.error("[bridge] Senden fehlgeschlagen", cause);
      error.value = String(cause);
      return null;
    }
  };

  /** Erzeugt einen neuen Kopplungscode (trennt die Extension). */
  const regenerate = async (): Promise<string> => {
    if (!deps) return "";
    const token = await deps.bridge.regenerateToken();
    pairingCode.value = token;
    return token;
  };

  /** Setzt die WSS-Relay-Adresse (leer schaltet den Relay ab). */
  const setRelayUrl = async (url: string): Promise<void> => {
    relayUrl.value = url.trim();
    await deps?.bridge.setRelayUrl(relayUrl.value);
  };

  return {
    connected,
    last,
    error,
    pairingCode,
    relayUrl,
    lastEvaluation,
    target,
    init,
    regenerate,
    setRelayUrl,
    roll
  };
});
