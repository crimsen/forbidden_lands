import type {
  CharacterRepository,
  CharacterState,
  PictureRepository
} from "@/model/character";
import type { RulesetRepository, RulesetRevision } from "@/model/ruleset";

/** Tiefe Kopie über JSON — entspricht dem, was die SQLite-Spalte speichert. */
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const createMemoryCharacterRepository = (): CharacterRepository => {
  const revisions = new Map<string, CharacterState[]>();
  return {
    async load(characterId) {
      return revisions.get(characterId)?.at(-1) ?? null;
    },
    async append(characterId, state) {
      const list = revisions.get(characterId) ?? [];
      list.push(clone(state));
      revisions.set(characterId, list);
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
