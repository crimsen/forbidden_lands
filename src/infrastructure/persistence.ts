import type { CharacterRepository, CharacterState } from "@/model/character";
import type { useCharacterStore } from "@/stores/character";

type CharacterStore = ReturnType<typeof useCharacterStore>;

/** Verzögerung, um Tippen nicht in eine Revision pro Tastendruck zu verwandeln. */
const SAVE_DELAY_MS = 800;

export interface CharacterHydration {
  /** Speichert ausstehende Änderungen sofort (z. B. beim Schließen). */
  flush(): Promise<void>;
}

/**
 * Lädt den neuesten Zustand in den Store (oder legt eine erste Revision an)
 * und speichert danach jede Änderung entprellt als neue Revision.
 */
export const hydrateCharacter = async (
  store: CharacterStore,
  repo: CharacterRepository,
  characterId: string
): Promise<CharacterHydration> => {
  const saved = await repo.load(characterId);
  if (saved) store.$patch(saved);

  const snapshot = () =>
    JSON.parse(JSON.stringify(store.$state)) as CharacterState;

  let ready = false;
  let dirty = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const saveNow = async () => {
    timer = undefined;
    if (!dirty) return;
    dirty = false;
    await repo.append(characterId, snapshot());
  };

  store.$subscribe(
    () => {
      if (!ready) return;
      dirty = true;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void saveNow(), SAVE_DELAY_MS);
    },
    { deep: true, flush: "sync" }
  );
  ready = true;

  if (!saved) {
    dirty = true;
    await saveNow();
  }

  return {
    async flush() {
      if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }
      await saveNow();
    }
  };
};
