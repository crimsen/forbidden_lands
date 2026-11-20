import { defineStore } from "pinia";
import { ref } from "vue";
import type { BridgeMessage, BridgeRepository } from "@/model/bridge";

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
          last.value = message;
          const resolve = message.id ? pending.get(message.id) : undefined;
          if (resolve && message.id) {
            pending.delete(message.id);
            resolve(message);
          }
        },
        value => (connected.value = value)
      )
      .catch(cause => (error.value = `Bridge-Listener: ${String(cause)}`));
  };

  /**
   * Schickt einen Würfelauftrag an die Extension und wartet auf ihr Ergebnis.
   * Fehler landen in `error`, die Rückgabe ist dann `null`.
   */
  const roll = async (
    notation: string,
    label: string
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
      const id = await deps.bridge.roll(notation, label);
      error.value = "";
      return await new Promise<BridgeMessage | null>(resolve => {
        const timer = setTimeout(() => {
          pending.delete(id);
          error.value = "Die Extension hat nicht geantwortet.";
          resolve(null);
        }, ROLL_TIMEOUT_MS);
        pending.set(id, message => {
          clearTimeout(timer);
          if (message.type === "roll-error") {
            error.value =
              typeof message.message === "string"
                ? message.message
                : "Der Wurf ist fehlgeschlagen.";
            resolve(null);
          } else {
            resolve(message);
          }
        });
      });
    } catch (cause) {
      error.value = String(cause);
      return null;
    }
  };

  return { connected, last, error, init, roll };
});
