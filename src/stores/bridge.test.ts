import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BridgeMessage, BridgeRepository } from "@/model/bridge";
import { useBridgeStore } from "./bridge";

interface FakeBridge {
  repository: BridgeRepository;
  emit: (message: BridgeMessage) => void;
  status: (connected: boolean) => void;
}

const fakeBridge = (): FakeBridge => {
  let onMessage: ((message: BridgeMessage) => void) | undefined;
  let onStatus: ((connected: boolean) => void) | undefined;
  return {
    repository: {
      status: async () => true,
      roll: async () => "roll-1",
      listen: async (message, status) => {
        onMessage = message;
        onStatus = status;
      }
    },
    emit: message => onMessage?.(message),
    status: connected => onStatus?.(connected)
  };
};

const setup = async () => {
  const bridge = fakeBridge();
  const store = useBridgeStore();
  store.init({ bridge: bridge.repository });
  await vi.advanceTimersByTimeAsync(0);
  return { bridge, store };
};

describe("bridge store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
  });

  afterEach(() => vi.useRealTimers());

  it("resolves the result belonging to the sent roll", async () => {
    const { bridge, store } = await setup();

    const result = store.roll("1d6", "Test");
    await vi.advanceTimersByTimeAsync(0);
    bridge.emit({
      type: "roll-result",
      id: "roll-1",
      result: { totalValue: 4 }
    });

    await expect(result).resolves.toMatchObject({ type: "roll-result" });
    expect(store.error).toBe("");
  });

  it("turns a roll-error into a message", async () => {
    const { bridge, store } = await setup();

    const result = store.roll("1d6", "Test");
    await vi.advanceTimersByTimeAsync(0);
    bridge.emit({ type: "roll-error", id: "roll-1", message: "Dice+ fehlt" });

    await expect(result).resolves.toBeNull();
    expect(store.error).toBe("Dice+ fehlt");
  });

  it("refuses to roll without a connection", async () => {
    const { bridge, store } = await setup();
    bridge.status(false);

    await expect(store.roll("1d6", "Test")).resolves.toBeNull();
    expect(store.error).toBe("Owlbear-Extension nicht verbunden.");
  });

  it("gives up when the extension stays silent", async () => {
    const { store } = await setup();

    const result = store.roll("1d6", "Test");
    await vi.advanceTimersByTimeAsync(30_000);

    await expect(result).resolves.toBeNull();
    expect(store.error).toBe("Die Extension hat nicht geantwortet.");
  });
});
