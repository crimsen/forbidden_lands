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

    expect(character.name).toBe("B");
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

  it("creates a character from a setup and saves it right away", async () => {
    const { store, repo } = setup();

    await store.create("Held", {
      name: "Held",
      kin: "Zwerge",
      profession: "Kämpfer",
      attributes: { Stärke: 6, Geschicklichkeit: 4, Verstand: 2, Empathie: 2 },
      skills: { Kraft: 3 },
      professionTalent: "Axtkämpfer",
      professionTalentLevel: 1,
      generalTalents: [],
      pride: "",
      darkSecret: "",
      appearance: { face: "", body: "", clothing: "" },
      reputation: 1,
      advancedMode: false,
      equipment: {
        rolledSilver: 0,
        granted: [],
        bought: [],
        supplies: [],
        mount: ""
      }
    });

    expect(store.creating).toBe(false);
    const saved = await repo.load(store.currentId);
    expect(saved?.name).toBe("Held");
    expect(saved?.kin).toBe("Zwerge");
    expect(saved?.attributes["Stärke"]?.value).toBe(6);
    expect(saved?.reputation).toBe(1);
  });

  it("leaves no character open when the last one is deleted", async () => {
    const { store } = setup();
    await store.create("A");

    await store.remove(store.currentId);

    expect(store.items).toHaveLength(0);
    expect(store.currentId).toBe("");
  });

  it("shows the live name of the open character", async () => {
    const { store } = setup();
    await store.create("Alt");
    const entry = store.items[0];
    if (!entry) throw new Error("Eintrag fehlt");

    useCharacterStore().name = "Neu";

    expect(store.displayName(entry)).toBe("Neu");
    expect(entry.name).toBe("Alt");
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
