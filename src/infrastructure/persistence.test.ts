import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hydrateCharacter } from "./persistence";
import { createMemoryCharacterRepository } from "./memory";
import { useCharacterStore } from "@/stores/character";

describe("hydrateCharacter", () => {
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => vi.useRealTimers());

  it("writes an initial revision for a new character", async () => {
    const repo = createMemoryCharacterRepository();
    const store = useCharacterStore();
    store.name = "Neu";

    await hydrateCharacter(store, repo, "c1");

    expect((await repo.load("c1"))?.name).toBe("Neu");
  });

  it("loads a stored character into the store", async () => {
    const repo = createMemoryCharacterRepository();
    const first = useCharacterStore();
    first.name = "Alt";
    await hydrateCharacter(first, repo, "c1");

    setActivePinia(createPinia());
    const second = useCharacterStore();
    await hydrateCharacter(second, repo, "c1");

    expect(second.name).toBe("Alt");
  });

  it("does not overwrite a stored character with the defaults", async () => {
    const repo = createMemoryCharacterRepository();
    const first = useCharacterStore();
    first.xp = 42;
    await hydrateCharacter(first, repo, "c1");

    setActivePinia(createPinia());
    const second = useCharacterStore();
    await hydrateCharacter(second, repo, "c1");

    expect(second.xp).toBe(42);
  });

  it("flush persists the current state immediately", async () => {
    const repo = createMemoryCharacterRepository();
    const store = useCharacterStore();
    const hydration = await hydrateCharacter(store, repo, "c1");

    store.name = "Geändert";
    await hydration.flush();

    expect((await repo.load("c1"))?.name).toBe("Geändert");
  });

  it("debounces changes until the delay has passed", async () => {
    vi.useFakeTimers();
    const repo = createMemoryCharacterRepository();
    const store = useCharacterStore();
    await hydrateCharacter(store, repo, "c1");

    store.name = "Später";
    expect((await repo.load("c1"))?.name).toBe("");

    await vi.advanceTimersByTimeAsync(1000);

    expect((await repo.load("c1"))?.name).toBe("Später");
  });
});
