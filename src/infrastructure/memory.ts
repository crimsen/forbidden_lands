import type { CharacterRepository, CharacterState } from "@/model/character";
import type { Ruleset, RulesetRepository } from "@/model/ruleset";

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
  const revisions: Ruleset[] = [];
  return {
    async load() {
      return revisions.at(-1) ?? null;
    },
    async append(ruleset) {
      revisions.push(clone(ruleset));
      return `rev-${revisions.length}`;
    }
  };
};
