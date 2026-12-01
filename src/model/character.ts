import type { Appearance, Attribute } from "./index";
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
  attributes: Record<string, Attribute>;
  appearance: Appearance;
  pride: string;
  darkSecret: string;
  skills: SkillRow[];
  xp: number;
  advancedMode: boolean;
  talents: TalentRow[];
  characterGear: GearSet;
  mounts: MountState[];
  willpower: number;
  reputation: number;
  /** Zusätzlicher Rüstungswert ohne Abnutzung und ohne Körperteil-Bezug. */
  naturalArmor: number;
  spellbook: string[];
  notes: string;
  money: Money;
  /** Freitext: aktuelle kritische Verletzung. */
  criticalInjury: string;
  /** IDs der aktiven Zustände (Hungrig, Durstig, …). */
  activeStates: string[];
  /** Panel-IDs, die auf dem Bogen eingeklappt sind. */
  collapsedPanels: string[];
}

/**
 * Speicher für Charaktere. Jede Änderung wird als neue Revision angehängt,
 * `load` liefert den neuesten Zustand.
 */
/** Kurzeintrag für die Charakterliste. */
export interface CharacterSummary {
  id: string;
  name: string;
  updatedAt: number;
}

/**
 * Speicher für Charaktere. Jede Änderung wird als neue Revision angehängt,
 * `load` liefert den neuesten Zustand.
 */
export interface CharacterRepository {
  load(characterId: string): Promise<CharacterState | null>;
  append(characterId: string, state: CharacterState): Promise<void>;
  /** Alle nicht gelöschten Charaktere. */
  list(): Promise<CharacterSummary[]>;
  /** Legt einen neuen, leeren Charakter an und liefert dessen ID. */
  create(name: string): Promise<string>;
  /** Soft-Delete: verschwindet aus der Liste, Revisionen bleiben erhalten. */
  remove(characterId: string): Promise<void>;
  /** Sorgt für einen Listeneintrag, auch wenn schon Revisionen existieren. */
  ensure(characterId: string, name: string): Promise<void>;
  /** Merkt sich den zuletzt geöffneten Charakter. */
  remember(characterId: string): Promise<void>;
}

/**
 * Speicher für das Charakterbild. Liegt bewusst außerhalb der Revisionen,
 * damit das Bild nicht in jedem Snapshot mitkopiert wird.
 */
export interface PictureRepository {
  load(characterId: string): Promise<string | null>;
  save(characterId: string, data: string | null): Promise<void>;
}
