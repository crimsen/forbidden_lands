import type {
  CharacterRepository,
  CharacterState,
  CharacterSummary,
  PictureRepository
} from "@/model/character";
import type { RulesetRepository, RulesetRevision } from "@/model/ruleset";
import type { SettingsRepository } from "@/model/settings";

/** Tiefe Kopie über JSON — entspricht dem, was die SQLite-Spalte speichert. */
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const createMemoryCharacterRepository = (): CharacterRepository => {
  const revisions = new Map<string, CharacterState[]>();
  const characters = new Map<string, CharacterSummary>();
  const meta = new Map<string, string>();
  let created = 0;

  const touch = (characterId: string, name: string) => {
    const existing = characters.get(characterId);
    characters.set(characterId, {
      id: characterId,
      // Ein leerer Name darf den Listennamen nicht löschen (wie in Rust).
      name: name || existing?.name || "",
      updatedAt: Date.now()
    });
  };

  return {
    async load(characterId) {
      return revisions.get(characterId)?.at(-1) ?? null;
    },
    async append(characterId, state) {
      const list = revisions.get(characterId) ?? [];
      list.push(clone(state));
      revisions.set(characterId, list);
      touch(characterId, state.name);
    },
    async list() {
      return [...characters.values()].map(entry => clone(entry));
    },
    async create(name) {
      created += 1;
      const id = `char-${created}`;
      touch(id, name);
      return id;
    },
    async remove(characterId) {
      characters.delete(characterId);
    },
    async ensure(characterId, name) {
      if (!characters.has(characterId)) touch(characterId, name);
    },
    async remember(characterId) {
      meta.set("current_character_id", characterId);
    }
  };
};

export const createMemoryRulesetRepository = (): RulesetRepository => {
  const revisions: RulesetRevision[] = [];
  return {
    async load() {
      return revisions.at(-1) ?? null;
    },
    async append(ruleset) {
      const id = `rev-${revisions.length + 1}`;
      revisions.push({ id, ruleset: clone(ruleset) });
      return id;
    }
  };
};

export const createMemoryPictureRepository = (): PictureRepository => {
  const pictures = new Map<string, string>();
  return {
    async load(characterId) {
      return pictures.get(characterId) ?? null;
    },
    async save(characterId, data) {
      if (data === null) pictures.delete(characterId);
      else pictures.set(characterId, data);
    }
  };
};

export const createMemorySettingsRepository = (): SettingsRepository => {
  const settings = new Map<string, string>();
  return {
    async load(key) {
      return settings.get(key) ?? null;
    },
    async save(key, value) {
      settings.set(key, value);
    }
  };
};
