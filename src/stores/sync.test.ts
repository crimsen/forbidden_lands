import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CharacterRepository, CharacterState } from "@/model/character";
import type { SyncReport, SyncRepository } from "@/model/sync";
import {
  createMemoryCharacterRepository,
  createMemoryPictureRepository
} from "@/infrastructure/memory";
import { useCharacterStore } from "./character";
import { useCharactersStore } from "./characters";
import { useSyncStore } from "./sync";

vi.mock("quasar", () => ({ Notify: { create: () => {} } }));

/** Minimaler Zustand — `$patch` mischt ihn in den Store. */
const state = (xp: number) =>
  ({ name: "Anna", xp }) as unknown as CharacterState;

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

  it("übernimmt einen Pull in den offenen Bogen, ohne ihn zurückzuschreiben", async () => {
    const raw = createMemoryCharacterRepository();
    let appends = 0;
    const charactersRepo: CharacterRepository = {
      ...raw,
      append: (id, value) => {
        appends += 1;
        return raw.append(id, value);
      }
    };
    const pictures = createMemoryPictureRepository();
    await charactersRepo.ensure("c1", "Anna");
    await charactersRepo.append("c1", state(1));
    // Ein Bild markiert den Store beim Öffnen sonst fälschlich als geändert.
    await pictures.save("c1", "data:image/png;base64,xxx");

    const characters = useCharactersStore();
    characters.init({ characters: charactersRepo, pictures });
    await characters.open("c1");
    const afterOpen = appends;

    // Fake-Sync: der "Server" liefert einen geänderten Stand (wie import_remote).
    const sync: SyncRepository = {
      configure: async () => {},
      status: async () => ({ configured: true, url: "https://server.example" }),
      now: async () => {
        await raw.append("c1", state(42));
        return { pulled: 1, pushed: 0, conflicts: [] };
      },
      resolve: async () => report()
    };

    // `init` startet den Abgleich automatisch (eingerichtet).
    useSyncStore().init({ sync });

    await vi.waitFor(() => expect(useCharacterStore().xp).toBe(42));
    expect(appends).toBe(afterOpen);
  });
});
