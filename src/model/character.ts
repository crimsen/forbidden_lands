import type { Appearance, Attribute, AttributeName } from "./index";
import type { SkillRow } from "./skill";
import type { TalentRow } from "./talents";
import type { GearSet, MountState } from "./gear";

export interface Money {
  gold: number;
  silver: number;
  copper: number;
}

/** Vollständiger, serialisierbarer Charakterzustand (Inhalt des Stores). */
export interface CharacterState {
  name: string;
  profession: string;
  kin: string;
  attributes: Record<AttributeName, Attribute>;
  appearance: Appearance;
  picture: string | undefined;
  skills: SkillRow[];
  xp: number;
  advancedMode: boolean;
  talents: TalentRow[];
  characterGear: GearSet;
  mounts: MountState[];
  willpower: number;
  spellbook: string[];
  notes: string;
  money: Money;
}

/**
 * Speicher für Charaktere. Jede Änderung wird als neue Revision angehängt,
 * `load` liefert den neuesten Zustand.
 */
export interface CharacterRepository {
  load(characterId: string): Promise<CharacterState | null>;
  append(characterId: string, state: CharacterState): Promise<void>;
}
