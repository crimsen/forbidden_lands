import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hydrateCharacter, hydratePicture } from "./persistence";
import {
  createMemoryCharacterRepository,
  createMemoryPictureRepository
} from "./memory";
import { useCharacterStore } from "@/stores/character";

describe("hydrateCharacter", () => {
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => vi.useRealTimers());

  it("writes an initial revision for a new character", async () => {
    const repo = createMemoryCharacterRepository();
    const store = useCharacterStore();
    const hydration = await hydrateCharacter(store, repo, "c1");

    store.name = "Neu";
    await hydration.flush();

    expect((await repo.load("c1"))?.name).toBe("Neu");
  });

  it("loads a stored character into the store", async () => {
    const repo = createMemoryCharacterRepository();
    const first = useCharacterStore();
    const firstHydration = await hydrateCharacter(first, repo, "c1");
    first.name = "Alt";
    await firstHydration.flush();

    setActivePinia(createPinia());
    const second = useCharacterStore();
    await hydrateCharacter(second, repo, "c1");

    expect(second.name).toBe("Alt");
  });

  it("does not overwrite a stored character with the defaults", async () => {
    const repo = createMemoryCharacterRepository();
    const first = useCharacterStore();
    const firstHydration = await hydrateCharacter(first, repo, "c1");
    first.xp = 42;
    await firstHydration.flush();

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

  it("stops saving once disposed", async () => {
    vi.useFakeTimers();
    const repo = createMemoryCharacterRepository();
    const store = useCharacterStore();
    const hydration = await hydrateCharacter(store, repo, "c1");

    store.name = "Erst";
    await hydration.flush();
    await hydration.dispose();

    store.name = "Danach";
    await vi.advanceTimersByTimeAsync(1000);

    expect((await repo.load("c1"))?.name).toBe("Erst");
  });

  it("leaves the picture out of the snapshot", async () => {
    const repo = createMemoryCharacterRepository();
    const store = useCharacterStore();
    const hydration = await hydrateCharacter(store, repo, "c1");
    store.name = "Test";
    store.picture = "data:image/png;base64,AAAA";
    await hydration.flush();

    const stored = await repo.load("c1");
    expect(stored?.name).toBe("Test");
    expect(stored as unknown as Record<string, unknown>).not.toHaveProperty(
      "picture"
    );
  });
});

describe("hydratePicture", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("loads the stored picture into the store", async () => {
    const repo = createMemoryPictureRepository();
    await repo.save("c1", "data:image/png;base64,AAAA");

    const store = useCharacterStore();
    await hydratePicture(store, repo, "c1");

    expect(store.picture).toBe("data:image/png;base64,AAAA");
  });

  it("saves a change and clears the row when the picture is removed", async () => {
    const repo = createMemoryPictureRepository();
    const store = useCharacterStore();
    await hydratePicture(store, repo, "c1");

    store.picture = "data:image/png;base64,AAAA";
    expect(await repo.load("c1")).toBe("data:image/png;base64,AAAA");

    store.picture = undefined;
    expect(await repo.load("c1")).toBeNull();
  });

  it("stops saving after the returned stop is called", async () => {
    const repo = createMemoryPictureRepository();
    const store = useCharacterStore();
    const stop = await hydratePicture(store, repo, "c1");

    stop();

    store.picture = "data:image/png;base64,AAAA";
    expect(await repo.load("c1")).toBeNull();
  });
});
