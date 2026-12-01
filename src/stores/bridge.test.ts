import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BridgeMessage, BridgeRepository } from "@/model/bridge";
import { useBridgeStore } from "./bridge";
import { useCharacterStore } from "./character";

// `Notify.create` aus dem Store braucht kein echtes Quasar-Plugin im Test.
vi.mock("quasar", () => ({ Notify: { create: () => {} } }));

interface SentRoll {
  notation: string;
  target: string;
}

interface FakeBridge {
  repository: BridgeRepository;
  emit: (message: BridgeMessage) => void;
  status: (connected: boolean) => void;
  sent: SentRoll[];
  messages: BridgeMessage[];
}

const fakeBridge = (): FakeBridge => {
  let onMessage: ((message: BridgeMessage) => void) | undefined;
  let onStatus: ((connected: boolean) => void) | undefined;
  const sent: SentRoll[] = [];
  const messages: BridgeMessage[] = [];
  return {
    repository: {
      status: async () => true,
      token: async () => "kopplungscode",
      regenerateToken: async () => "neuer-kopplungscode",
      roll: async (notation, _label, target) => {
        sent.push({ notation, target });
        return "roll-1";
      },
      send: async message => {
        messages.push(message);
      },
      relayUrl: async () => "",
      setRelayUrl: async () => {},
      listen: async (message, status) => {
        onMessage = message;
        onStatus = status;
      }
    },
    sent,
    messages,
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

  it("forwards the chosen roll target", async () => {
    const { bridge, store } = await setup();

    const result = store.roll("1d6", "Test", "gm_only");
    await vi.advanceTimersByTimeAsync(0);
    bridge.emit({ type: "roll-result", id: "roll-1" });

    await expect(result).resolves.toMatchObject({ type: "roll-result" });
    expect(bridge.sent).toEqual([{ notation: "1d6", target: "gm_only" }]);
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

  it("verrechnet Strapazieren: Attributschaden und Willenskraft", async () => {
    const { bridge } = await setup();
    const character = useCharacterStore();
    character.attributes["Stärke"] = { value: 3, health: 0 };

    bridge.emit({
      type: "roll-request",
      requestId: "r1",
      kind: "check",
      params: {
        label: "Probe",
        attribute: "Stärke",
        attributeDice: 3,
        artifacts: []
      },
      target: "everyone"
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(bridge.sent).toHaveLength(1);

    // Zwei 1en auf Stärke.
    bridge.emit({
      type: "roll-result",
      id: "roll-1",
      result: {
        result: {
          totalValue: 0,
          rollSummary: "",
          groups: [
            {
              description: "Stärke",
              dice: [{ value: 1 }, { value: 1 }, { value: 2 }],
              total: 4
            }
          ]
        }
      }
    });
    await vi.advanceTimersByTimeAsync(0);

    bridge.emit({ type: "roll-push", requestId: "r1" });
    await vi.advanceTimersByTimeAsync(0);

    expect(character.attributes["Stärke"]?.health).toBe(2);
    expect(character.willpower).toBe(2);
  });
});
