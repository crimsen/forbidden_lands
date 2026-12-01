import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SyncReport, SyncRepository } from "@/model/sync";
import { useSyncStore } from "./sync";

vi.mock("quasar", () => ({ Notify: { create: () => {} } }));

const report = (conflicts: SyncReport["conflicts"] = []): SyncReport => ({
  pulled: 0,
  pushed: 0,
  conflicts
});

interface FakeSync {
  repository: SyncRepository;
  nowCalls: () => number;
}

const fakeSync = (
  configured: boolean,
  result: SyncReport = report()
): FakeSync => {
  let nowCalls = 0;
  return {
    repository: {
      configure: async () => {},
      status: async () => ({ configured, url: "https://server.example" }),
      now: async () => {
        nowCalls += 1;
        return result;
      },
      resolve: async () => report()
    },
    nowCalls: () => nowCalls
  };
};

describe("useSyncStore", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("gleicht beim Start automatisch ab, wenn eingerichtet", async () => {
    const fake = fakeSync(true);
    useSyncStore().init({ sync: fake.repository });
    await vi.waitFor(() => expect(fake.nowCalls()).toBe(1));
  });

  it("macht ohne Einrichtung keinen Netzaufruf", async () => {
    const fake = fakeSync(false);
    useSyncStore().init({ sync: fake.repository });
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(fake.nowCalls()).toBe(0);
  });

  it("legt Konflikte aus dem Bericht ab", async () => {
    const conflict = {
      characterId: "c1",
      name: "Anna",
      local: JSON.stringify({ name: "Anna" }),
      remote: JSON.stringify({ name: "Anna", notes: "Blei" }),
      localUpdated: 1,
      remoteRev: 2
    };
    const store = useSyncStore();
    store.init({ sync: fakeSync(true, report([conflict])).repository });
    await vi.waitFor(() => expect(store.conflicts).toHaveLength(1));
  });
});
