import { defineStore } from "pinia";
import { ref } from "vue";
import type { BridgeMessage, BridgeRepository } from "@/model/bridge";

/** Repositories kommen aus dem Boot — der Store kennt keine Infrastruktur. */
export interface BridgeDependencies {
  bridge: BridgeRepository;
}

export const useBridgeStore = defineStore("bridge", () => {
  const connected = ref(false);
  const last = ref<BridgeMessage | null>(null);
  const error = ref("");

  let deps: BridgeDependencies | null = null;

  const init = (dependencies: BridgeDependencies) => {
    deps = dependencies;
    void deps.bridge
      .status()
      .then(value => (connected.value = value))
      .catch(() => (connected.value = false));
    void deps.bridge
      .listen(
        message => (last.value = message),
        value => (connected.value = value)
      )
      .catch(cause => (error.value = `Bridge-Listener: ${String(cause)}`));
  };

  /** Schickt einen Würfelauftrag an die Extension; Fehler landen in `error`. */
  const roll = async (notation: string, label: string) => {
    if (!deps) return;
    try {
      await deps.bridge.roll(notation, label);
      error.value = "";
    } catch (cause) {
      error.value = String(cause);
    }
  };

  return { connected, last, error, init, roll };
});
