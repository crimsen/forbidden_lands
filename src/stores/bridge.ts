import { defineStore } from "pinia";
import { ref } from "vue";
import type {
  BridgeMessage,
  BridgeRepository,
  RollTarget
} from "@/model/bridge";

/** Repositories kommen aus dem Boot — der Store kennt keine Infrastruktur. */
export interface BridgeDependencies {
  bridge: BridgeRepository;
}

/** Dice+ bricht selbst nach 20 s ab; die App wartet etwas länger. */
const ROLL_TIMEOUT_MS = 30_000;

export const useBridgeStore = defineStore("bridge", () => {
  const connected = ref(false);
  const last = ref<BridgeMessage | null>(null);
  const error = ref("");
  /** Zuletzt gewähltes Wurfziel; gilt für alle Dialoge dieser Sitzung. */
  const target = ref<RollTarget>("everyone");

  let deps: BridgeDependencies | null = null;
  const pending = new Map<string, (message: BridgeMessage) => void>();

  const init = (dependencies: BridgeDependencies) => {
    deps = dependencies;
    void deps.bridge
      .status()
      .then(value => (connected.value = value))
      .catch(() => (connected.value = false));
    void deps.bridge
      .listen(
        message => {
          console.log("[bridge] Nachricht", message.type, message.id, message);
          last.value = message;
          const resolve = message.id ? pending.get(message.id) : undefined;
          if (resolve && message.id) {
            pending.delete(message.id);
            resolve(message);
          }
        },
        value => {
          console.log("[bridge] Status", value);
          connected.value = value;
        }
      )
      .catch(cause => (error.value = `Bridge-Listener: ${String(cause)}`));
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

  return { connected, last, error, target, init, roll };
});
