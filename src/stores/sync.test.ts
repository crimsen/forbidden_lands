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

const { notify } = vi.hoisted(() => ({ notify: vi.fn() }));
vi.mock("quasar", () => ({ Notify: { create: notify } }));

/** Minimaler Zustand — `$patch` mischt ihn in den Store. */
const state = (xp: number) =>
  ({ name: "Anna", xp }) as unknown as CharacterState;

const report = (conflicts: SyncReport["conflicts"] = []): SyncReport => ({
  pulled: 0,
  pushed: 0,
  conflicts
});

const conflict = (characterId: string) => ({
  characterId,
  name: "Anna",
  local: JSON.stringify({ name: "Anna" }),
  remote: JSON.stringify({ name: "Anna", notes: "Blei" }),
  localUpdated: 1,
  remoteRev: 2
});

/** Fake-Repository; Standard: eingerichtet, kein laufender Abgleich. */
const repository = (
  overrides: Partial<SyncRepository> = {}
): SyncRepository => ({
  configure: async () => {},
  status: async () => ({ configured: true, url: "https://server.example" }),
  now: async () => report(),
  resolve: async () => report(),
  compare: async characterId => conflict(characterId),
  autoSyncMinutes: async () => 0,
  setAutoSyncMinutes: async () => {},
  ...overrides
});

describe("useSyncStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    notify.mockClear();
  });

  it("gleicht beim Start automatisch ab, wenn eingerichtet", async () => {
    let calls = 0;
    useSyncStore().init({
      sync: repository({
        now: async () => {
          calls += 1;
          return report();
        }
      })
    });
    await vi.waitFor(() => expect(calls).toBe(1));
  });

  it("macht ohne Einrichtung keinen Netzaufruf", async () => {
    let calls = 0;
    useSyncStore().init({
      sync: repository({
        status: async () => ({ configured: false, url: "" }),
        now: async () => {
          calls += 1;
          return report();
        }
      })
    });
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(calls).toBe(0);
  });

  it("legt Konflikte aus dem Bericht ab", async () => {
    const store = useSyncStore();
    store.init({
      sync: repository({ now: async () => report([conflict("c1")]) })
    });
    await vi.waitFor(() => expect(store.conflicts).toHaveLength(1));
  });

  it("meldet denselben Konflikt nur einmal", async () => {
    const store = useSyncStore();
    store.init({
      sync: repository({ now: async () => report([conflict("c1")]) })
    });
    await vi.waitFor(() => expect(store.conflicts).toHaveLength(1));

    await store.now();
    await store.now();

    const messages = notify.mock.calls
      .map(call => String(call[0]?.message ?? ""))
      .filter(text => text.includes("Konflikte"));
    expect(messages).toHaveLength(1);
  });

  it("gleicht laufend ab, wenn ein Intervall gesetzt ist", async () => {
    vi.useFakeTimers();
    try {
      let calls = 0;
      useSyncStore().init({
        sync: repository({
          now: async () => {
            calls += 1;
            return report();
          },
          autoSyncMinutes: async () => 1
        })
      });

      await vi.advanceTimersByTimeAsync(1);
      expect(calls).toBe(1);

      await vi.advanceTimersByTimeAsync(60_000);
      expect(calls).toBe(2);

      await vi.advanceTimersByTimeAsync(60_000);
      expect(calls).toBe(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reicht den Vergleich durch", async () => {
    const store = useSyncStore();
    store.init({ sync: repository() });
    const result = await store.compare("c9");
    expect(result?.characterId).toBe("c9");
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
    const sync = repository({
      now: async () => {
        await raw.append("c1", state(42));
        return { pulled: 1, pushed: 0, conflicts: [] };
      }
    });

    // `init` startet den Abgleich automatisch (eingerichtet).
    useSyncStore().init({ sync });

    await vi.waitFor(() => expect(useCharacterStore().xp).toBe(42));
    expect(appends).toBe(afterOpen);
  });
});
