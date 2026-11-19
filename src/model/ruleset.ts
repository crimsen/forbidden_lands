import { WEAPONS, type Weapon } from "./weapons";
import { ARMOR_ITEMS, type ArmorItem } from "./armor";
import { ITEMS, type GearItem } from "./items";
import { FIXED_CONSUMABLES } from "./consumables";
import { ANIMALS, type Animal } from "./animals";
import { TALENTS, type Talent } from "./talents";
import {
  SPELLS,
  SPELL_DISCIPLINES,
  type Spell,
  type SpellDiscipline
} from "./spells";
import { SKILLS, type SkillAttribute } from "./skill";
import { KIN_OPTIONS, PROFESSION_OPTIONS } from "./index";

/** Fertigkeitsvorlage: nur Name und Attribut, der Wert gehört zum Charakter. */
export interface SkillTemplate {
  name: string;
  attribute: SkillAttribute;
}

/** Alle Stammdaten (Regelwerk) an einer Stelle: reine Daten, keine Regeln. */
export interface Ruleset {
  weapons: Weapon[];
  armor: ArmorItem[];
  items: GearItem[];
  consumables: string[];
  animals: Animal[];
  talents: Talent[];
  spells: Spell[];
  spellDisciplines: SpellDiscipline[];
  skills: SkillTemplate[];
  kinOptions: string[];
  professionOptions: string[];
}

/** Stammdaten aus den TS-Katalogen — einmaliger Seed für eine leere Datenbank. */
export const seedRuleset = (): Ruleset => ({
  weapons: WEAPONS.map(weapon => ({ ...weapon })),
  armor: ARMOR_ITEMS.map(item => ({ ...item })),
  items: ITEMS.map(item => ({ ...item })),
  consumables: [...FIXED_CONSUMABLES],
  animals: ANIMALS.map(animal => ({ ...animal })),
  talents: TALENTS.map(talent => ({ ...talent })),
  spells: SPELLS.map(spell => ({ ...spell })),
  spellDisciplines: [...SPELL_DISCIPLINES],
  skills: SKILLS.map(({ name, attribute }) => ({ name, attribute })),
  kinOptions: [...KIN_OPTIONS],
  professionOptions: [...PROFESSION_OPTIONS]
});

/** Speicher für Stammdaten (Revisionen wie beim Charakter). */
export interface RulesetRepository {
  /** Neuestes Regelwerk oder null, wenn noch keines gespeichert wurde. */
  load(): Promise<Ruleset | null>;
  /** Schreibt ein Regelwerk als neue Revision und liefert deren ID. */
  append(ruleset: Ruleset): Promise<string>;
}
