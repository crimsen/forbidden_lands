import { defineStore } from "pinia";
import { ref } from "vue";
import type {
  CharacterRepository,
  CharacterState,
  CharacterSummary,
  PictureRepository
} from "@/model/character";
import {
  BACKUP_FILE_VERSION,
  CHARACTER_FILE_KIND,
  type CharacterFile
} from "@/model/backup";
import type { CharacterHydration } from "@/infrastructure/persistence";
import { hydrateCharacter, hydratePicture } from "@/infrastructure/persistence";
import type { CharacterSetup } from "@/model/creation";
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
  /** true, solange der Erstellungs-Wizard offen ist. */
  const creating = ref(false);

  let deps: CharacterDependencies | null = null;
  let hydration: CharacterHydration | null = null;
  let stopPicture: (() => void) | null = null;

  const init = (dependencies: CharacterDependencies) => {
    deps = dependencies;
  };

  /** Beendet das Mitschreiben des aktuellen Charakters (speichert vorher). */
  const release = async () => {
    await hydration?.dispose();
    stopPicture?.();
    hydration = null;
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

    hydration = await hydrateCharacter(character, deps.characters, characterId);

    // Ein frisch angelegter Charakter übernimmt den vergebenen Namen (echte
    // Änderung, wird gespeichert).
    if (name && !character.name) character.name = name;

    // Interner Aufbau ist keine Nutzer-Änderung: pausieren, sonst würde ein
    // erneutes Öffnen (z. B. nach einem Cloud-Import) den geladenen Stand als
    // alte Revision zurückschreiben und den Import verdecken.
    hydration.pause();
    character.reconcileAttributes(useCatalogStore().attributes);
    character.reconcileMounts();
    await deps.characters.ensure(
      characterId,
      character.name || NEW_CHARACTER_NAME
    );
    stopPicture = await hydratePicture(character, deps.pictures, characterId);
    hydration.resume();

    await deps.characters.remember(characterId);

    currentId.value = characterId;
    await refresh();
  };

  const create = async (name = NEW_CHARACTER_NAME, setup?: CharacterSetup) => {
    if (!deps) return;
    const id = await deps.characters.create(name);
    await open(id, setup?.name || name);

    if (setup) {
      character.applySetup(setup);
      await hydration?.flush();
    }
    creating.value = false;
    await refresh();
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

  /** Inhalt für einen Charakter-Export (Bild getrennt, wie beim Speichern). */
  const exportCurrent = (): CharacterFile | null => {
    if (!currentId.value) return null;
    const { picture, ...state } = JSON.parse(
      JSON.stringify(character.$state)
    ) as Record<string, unknown> & { picture?: unknown };
    return {
      kind: CHARACTER_FILE_KIND,
      version: BACKUP_FILE_VERSION,
      id: currentId.value,
      name: character.name,
      picture: typeof picture === "string" ? picture : null,
      state: state as unknown as CharacterState
    };
  };

  /**
   * Legt einen importierten Charakter an. „replace“ überschreibt den Charakter
   * mit derselben Herkunfts-ID, falls er existiert — sonst wird neu angelegt.
   */
  const importCharacter = async (
    file: CharacterFile,
    mode: "add" | "replace"
  ) => {
    if (!deps) return;
    const replace =
      mode === "replace" && items.value.some(entry => entry.id === file.id);
    const id = replace ? file.id : await deps.characters.create(file.name);

    await release();
    await deps.characters.append(id, file.state);
    await deps.pictures.save(id, file.picture);
    await deps.characters.ensure(id, file.name);
    await refresh();
    await open(id);
  };

  return {
    items,
    currentId,
    creating,
    displayName,
    init,
    refresh,
    open,
    create,
    remove,
    exportCurrent,
    importCharacter,
    startCreate: () => {
      creating.value = true;
    },
    cancelCreate: () => {
      creating.value = false;
    }
  };
});
