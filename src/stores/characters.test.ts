import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { useCharactersStore } from "./characters";
import { useCharacterStore } from "./character";
import type { CharacterRepository } from "@/model/character";
import {
  createMemoryCharacterRepository,
  createMemoryPictureRepository
} from "@/infrastructure/memory";

describe("characters store", () => {
  beforeEach(() => setActivePinia(createPinia()));

  const setup = () => {
    const repo: CharacterRepository = createMemoryCharacterRepository();
    const store = useCharactersStore();
    store.init({
      characters: repo,
      pictures: createMemoryPictureRepository()
    });
    return { store, repo };
  };

  it("creates and opens a new character", async () => {
    const { store } = setup();

    await store.create("Held");

    expect(store.items).toHaveLength(1);
    expect(store.items[0]?.name).toBe("Held");
    expect(store.currentId).toBe(store.items[0]?.id);
  });

  it("starts a new character from the catalog defaults", async () => {
    const { store } = setup();
    await store.create("A");
    const character = useCharacterStore();
    character.name = "Geändert";
    character.xp = 50;

    await store.create("B");

    expect(character.name).toBe("");
    expect(character.xp).toBe(0);
    expect(character.skills.length).toBeGreaterThan(0);
  });

  it("stores each change under the character that was open", async () => {
    const { store, repo } = setup();

    await store.create("A");
    const first = store.currentId;
    useCharacterStore().name = "Charakter A";

    await store.create("B");
    const second = store.currentId;
    useCharacterStore().name = "Charakter B";

    await store.open(first);

    expect((await repo.load(first))?.name).toBe("Charakter A");
    expect((await repo.load(second))?.name).toBe("Charakter B");
  });

  it("falls back to a fresh character when the last one is deleted", async () => {
    const { store } = setup();
    await store.create("A");
    const first = store.currentId;

    await store.remove(first);

    expect(store.items).toHaveLength(1);
    expect(store.currentId).not.toBe(first);
    expect(store.items[0]?.id).toBe(store.currentId);
  });

  it("keeps the current character when another one is deleted", async () => {
    const { store } = setup();
    await store.create("A");
    await store.create("B");
    const current = store.currentId;
    const other = store.items.find(row => row.id !== current)?.id ?? "";

    await store.remove(other);

    expect(store.currentId).toBe(current);
    expect(store.items).toHaveLength(1);
  });
});
