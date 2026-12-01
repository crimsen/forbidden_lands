import { watch } from "vue";
import type {
  CharacterRepository,
  CharacterState,
  PictureRepository
} from "@/model/character";
import type { useCharacterStore } from "@/stores/character";

type CharacterStore = ReturnType<typeof useCharacterStore>;

/** Verzögerung, um Tippen nicht in eine Revision pro Tastendruck zu verwandeln. */
const SAVE_DELAY_MS = 800;

export interface CharacterHydration {
  /** Speichert ausstehende Änderungen sofort (z. B. beim Schließen). */
  flush(): Promise<void>;
  /** Speichert ausstehendes und beendet das Mitschreiben des Stores. */
  dispose(): Promise<void>;
  /** Pausiert das Mitschreiben für internen Aufbau (kein Nutzer-Edit). */
  pause(): void;
  /** Nimmt das Mitschreiben wieder auf. */
  resume(): void;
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
  else store.reset();

  // Das Bild liegt in eigener Tabelle und gehört nicht in den Snapshot.
  const snapshot = (): CharacterState => {
    const state = JSON.parse(JSON.stringify(store.$state)) as Record<
      string,
      unknown
    >;
    delete state.picture;
    return state as unknown as CharacterState;
  };

  let ready = false;
  let dirty = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const saveNow = async () => {
    timer = undefined;
    if (!dirty) return;
    dirty = false;
    await repo.append(characterId, snapshot());
  };

  const unsubscribe = store.$subscribe(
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

  const flush = async () => {
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
    await saveNow();
  };

  return {
    flush,
    async dispose() {
      await flush();
      unsubscribe();
    },
    pause() {
      ready = false;
    },
    resume() {
      ready = true;
    }
  };
};

/**
 * Lädt das Bild in den Store und speichert es bei jeder Änderung sofort
 * (ein Bildwechsel ist eine seltene, explizite Aktion). Liefert eine Funktion,
 * die das Mitschreiben beendet.
 */
export const hydratePicture = async (
  store: CharacterStore,
  repo: PictureRepository,
  characterId: string
): Promise<() => void> => {
  const saved = await repo.load(characterId);
  if (saved !== null) store.picture = saved;

  return watch(
    () => store.picture,
    picture => void repo.save(characterId, picture ?? null),
    { flush: "sync" }
  );
};
