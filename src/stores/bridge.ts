import { defineStore } from "pinia";
import { ref, watch } from "vue";
import type {
  BridgeMessage,
  BridgeRepository,
  RollTarget
} from "@/model/bridge";
import type { CharacterState } from "@/model/character";
import { buildCharacterView } from "@/model/characterView";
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

export const useBridgeStore = defineStore("bridge", () => {
  const catalog = useCatalogStore();
  const character = useCharacterStore();
  const characters = useCharactersStore();

  const connected = ref(false);
  const last = ref<BridgeMessage | null>(null);
  const error = ref("");
  /** Kopplungscode für die Extension (in den Einstellungen sichtbar). */
  const pairingCode = ref("");
  /** Zuletzt gewähltes Wurfziel; gilt für alle Dialoge dieser Sitzung. */
  const target = ref<RollTarget>("everyone");

  let deps: BridgeDependencies | null = null;
  const pending = new Map<string, (message: BridgeMessage) => void>();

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

  /** Folge eines Wurfs aus der Extension anwenden (nur Verbrauchsgüter). */
  const applyRollResult = (message: BridgeMessage) => {
    if (message.kind !== "consumable") return;
    const id = typeof message.refId === "string" ? message.refId : "";
    const value = typeof message.value === "number" ? message.value : NaN;
    if (!id || !Number.isFinite(value)) return;
    character.useConsumableRoll(id, value);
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
          if (message.type === "character-roll-result") {
            applyRollResult(message);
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

  return {
    connected,
    last,
    error,
    pairingCode,
    target,
    init,
    roll
  };
});
