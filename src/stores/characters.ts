import { defineStore } from "pinia";
import { ref } from "vue";
import type {
  CharacterRepository,
  CharacterSummary,
  PictureRepository
} from "@/model/character";
import { hydrateCharacter, hydratePicture } from "@/infrastructure/persistence";
import { useCatalogStore } from "@/stores/catalog";
import { useCharacterStore } from "@/stores/character";

/** Repositories kommen aus dem Boot — der Store kennt keine Infrastruktur. */
export interface CharacterDependencies {
  characters: CharacterRepository;
  pictures: PictureRepository;
}

const NEW_CHARACTER_NAME = "Neuer Charakter";

export const useCharactersStore = defineStore("characters", () => {
  const character = useCharacterStore();

  const items = ref<CharacterSummary[]>([]);
  const currentId = ref("");

  let deps: CharacterDependencies | null = null;
  let disposeCharacter: (() => Promise<void>) | null = null;
  let stopPicture: (() => void) | null = null;

  const init = (dependencies: CharacterDependencies) => {
    deps = dependencies;
  };

  /** Beendet das Mitschreiben des aktuellen Charakters (speichert vorher). */
  const release = async () => {
    await disposeCharacter?.();
    stopPicture?.();
    disposeCharacter = null;
    stopPicture = null;
  };

  const refresh = async () => {
    if (!deps) return;
    items.value = await deps.characters.list();
  };

  /**
   * Listenname. Der offene Charakter liefert seinen Namen live aus dem Store,
   * damit Tippen im Menü sofort sichtbar ist.
   */
  const displayName = (entry: CharacterSummary) =>
    (entry.id === currentId.value && character.name
      ? character.name
      : entry.name) || NEW_CHARACTER_NAME;

  const open = async (characterId: string, name?: string) => {
    if (!deps) return;
    await release();

    const hydration = await hydrateCharacter(
      character,
      deps.characters,
      characterId
    );
    disposeCharacter = () => hydration.dispose();

    // Ein frisch angelegter Charakter übernimmt den vergebenen Namen.
    if (name && !character.name) character.name = name;

    character.reconcileAttributes(useCatalogStore().attributes);
    await deps.characters.ensure(
      characterId,
      character.name || NEW_CHARACTER_NAME
    );
    stopPicture = await hydratePicture(character, deps.pictures, characterId);
    await deps.characters.remember(characterId);

    currentId.value = characterId;
    await refresh();
  };

  const create = async (name = NEW_CHARACTER_NAME) => {
    if (!deps) return;
    await open(await deps.characters.create(name), name);
  };

  /** Ohne verbleibenden Charakter bleibt die Liste leer (Erstellen-Seite). */
  const remove = async (characterId: string) => {
    if (!deps) return;

    if (characterId === currentId.value) {
      await release();
      currentId.value = "";
    }
    await deps.characters.remove(characterId);
    await refresh();

    if (currentId.value === "") {
      const next = items.value[0];
      if (next) await open(next.id);
    }
  };

  return {
    items,
    currentId,
    displayName,
    init,
    refresh,
    open,
    create,
    remove
  };
});
