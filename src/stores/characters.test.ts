import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { useCharactersStore } from "./characters";
import { useCharacterStore } from "./character";
import type { CharacterRepository, CharacterState } from "@/model/character";
import type { CharacterFile } from "@/model/backup";
import {
  createMemoryCharacterRepository,
  createMemoryPictureRepository
} from "@/infrastructure/memory";

/** Minimaler Zustand — `$patch` mischt ihn in den Store. */
const state = (xp: number) =>
  ({ name: "Anna", xp }) as unknown as CharacterState;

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

  /** Datei-Inhalt aus dem offenen Charakter mit ein paar Abweichungen. */
  const fileFor = (
    store: ReturnType<typeof useCharactersStore>,
    overrides: { id?: string; name?: string; xp?: number }
  ): CharacterFile => {
    const current = store.exportCurrent();
    if (!current) throw new Error("kein offener Charakter");
    const name = overrides.name ?? current.name;
    return {
      ...current,
      id: overrides.id ?? current.id,
      name,
      picture: null,
      state: { ...current.state, name, xp: overrides.xp ?? current.state.xp }
    };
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

  it("exportiert den offenen Charakter mit getrenntem Bild", async () => {
    const { store } = setup();
    await store.create("Held");
    const character = useCharacterStore();
    character.xp = 12;
    character.picture = "data:image/png;base64,AAAA";

    const file = store.exportCurrent();

    expect(file?.name).toBe("Held");
    expect(file?.id).toBe(store.currentId);
    expect(file?.state.xp).toBe(12);
    expect(file?.picture).toBe("data:image/png;base64,AAAA");
    expect(file?.state).not.toHaveProperty("picture");
  });

  it("legt einen importierten Charakter zusätzlich an", async () => {
    const { store } = setup();
    await store.create("A");
    const file = fileFor(store, { id: "fremd", name: "Import", xp: 7 });

    await store.importCharacter(file, "add");

    expect(store.items).toHaveLength(2);
    expect(store.items.some(entry => entry.id === "fremd")).toBe(false);
    expect(useCharacterStore().xp).toBe(7);
  });

  it("ersetzt beim Import einen Charakter mit gleicher Herkunft", async () => {
    const { store, repo } = setup();
    await store.create("A");
    const id = store.currentId;
    const file = fileFor(store, { id, name: "Neu", xp: 99 });

    await store.importCharacter(file, "replace");

    expect(store.items).toHaveLength(1);
    expect(store.currentId).toBe(id);
    expect((await repo.load(id))?.name).toBe("Neu");
    expect((await repo.load(id))?.xp).toBe(99);
  });

  it("verdeckt einen Cloud-Import beim erneuten Öffnen nicht", async () => {
    const raw = createMemoryCharacterRepository();
    let appends = 0;
    const repo: CharacterRepository = {
      ...raw,
      append: (id, value) => {
        appends += 1;
        return raw.append(id, value);
      }
    };
    const pictures = createMemoryPictureRepository();
    await repo.ensure("c1", "Anna");
    await repo.append("c1", state(1));
    // Ein Bild lässt den Store beim Öffnen sonst fälschlich "dirty" werden.
    await pictures.save("c1", "data:image/png;base64,xxx");

    const store = useCharactersStore();
    store.init({ characters: repo, pictures });

    await store.open("c1");
    const afterFirstOpen = appends;

    // Cloud-Sync hängt den Serverstand als neue Revision an (nicht gezählt).
    await raw.append("c1", state(42));

    // Wie `applyReport` nach einem Pull: offenen Bogen neu laden.
    await store.open("c1");

    expect(useCharacterStore().xp).toBe(42);
    expect(appends).toBe(afterFirstOpen);
  });
});
