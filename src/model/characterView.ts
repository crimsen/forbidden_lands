import type { CharacterState } from "./character";
import type { Ruleset } from "./ruleset";
import { EVENT_ROLL, rollNotation } from "./roll";
import { armorRollNotation } from "./armor";
import { resourceRollNotation } from "./consumables";
import { weaponBonusDice } from "./weapons";
import { carryCapacity, packeselBonus } from "./load";
import { gearSetLoad } from "./gear";
import { kinTalentFor, learnableTalents } from "./talents";
import { DISCIPLINE_TALENT, availableSpells } from "./spells";

/** Gruppen, in die die Extension die Wurf-Buttons einsortiert. */
export type RollGroup =
  | "attribute"
  | "skill"
  | "weapon"
  | "armor"
  | "consumable"
  | "event";

/** Vorberechneter Wurf-Button; `apply` markiert Würfe mit Folge in der App. */
export interface RollButton {
  id: string;
  group: RollGroup;
  label: string;
  notation: string;
  /** Folge, die die App nach dem Wurf anwenden muss (nur Verbrauchsgüter). */
  apply?: "consumable";
  /** ID des Verbrauchsguts für die Folge. */
  refId?: string;
}

/** Anzeigemodell des offenen Charakters für die Extension (kein Bild). */
export interface CharacterView {
  state: CharacterState;
  derived: {
    capacity: number;
    currentLoad: number;
    remainingLoad: number;
    magicRanks: Record<string, number>;
    kinTalent: string | null;
    castableSpells: string[];
    /** Talente, die der Charakter laut Regelwerk lernen darf (Namen). */
    learnableTalents: string[];
  };
  rolls: RollButton[];
}

const MAGIC_TALENT_NAMES = Object.values(DISCIPLINE_TALENT);

const magicRanks = (state: CharacterState): Record<string, number> => {
  const ranks: Record<string, number> = {};
  for (const name of MAGIC_TALENT_NAMES) {
    ranks[name] = state.talents.find(row => row.name === name)?.level ?? 0;
  }
  return ranks;
};

const attributeDice = (state: CharacterState, attribute: string): number => {
  const value = state.attributes[attribute];
  if (!value) return 0;
  return Math.max(0, value.value - value.health);
};

const capacity = (state: CharacterState): number => {
  const strength = state.attributes["Stärke"]?.value ?? 0;
  const packesel =
    state.talents.find(row => row.name === "Packesel")?.level ?? 0;
  return carryCapacity(strength) + packeselBonus(packesel);
};

/** Würfe, die in der Extension als Buttons erscheinen. */
const buildRolls = (state: CharacterState): RollButton[] => {
  const rolls: RollButton[] = [];

  for (const [name] of Object.entries(state.attributes)) {
    const dice = attributeDice(state, name);
    if (dice > 0) {
      rolls.push({
        id: `attribute:${name}`,
        group: "attribute",
        label: name,
        notation: rollNotation({ attributeDice: dice, attribute: name })
      });
    }
  }

  for (const skill of state.skills) {
    const notation = rollNotation({
      attributeDice: attributeDice(state, skill.attribute),
      attribute: skill.attribute,
      skillDice: skill.value,
      skill: skill.name
    });
    if (notation) {
      rolls.push({
        id: `skill:${skill.name}`,
        group: "skill",
        label: `${skill.name} (${skill.attribute})`,
        notation
      });
    }
  }

  for (const entry of state.characterGear.weapons) {
    const weapon = entry.data;
    const close = weapon.range === "Arm" || weapon.range === "Nah";
    const skillName = close ? "Nahkampf" : "Fernkampf";
    const skill = state.skills.find(row => row.name === skillName);
    const attribute = skill?.attribute ?? "Stärke";
    const notation = rollNotation({
      attributeDice: attributeDice(state, attribute),
      attribute,
      skillDice: skill?.value ?? 0,
      skill: skillName,
      weaponDice: weaponBonusDice(weapon.bonus),
      weapon: weapon.name
    });
    if (notation) {
      rolls.push({
        id: `weapon:${entry.id}`,
        group: "weapon",
        label: weapon.name,
        notation
      });
    }
  }

  const equipped = state.characterGear.armor
    .filter(row => row.equipped && row.data.rating > 0)
    .map(row => row.data);
  if (equipped.length > 0) {
    rolls.push({
      id: "armor",
      group: "armor",
      label: "Rüstungswurf",
      notation: armorRollNotation(equipped)
    });
  }

  for (const entry of state.characterGear.consumables) {
    if (!entry.data.die) continue;
    rolls.push({
      id: `consumable:${entry.id}`,
      group: "consumable",
      label: `${entry.data.name} (${entry.data.die})`,
      notation: resourceRollNotation(entry.data.name, entry.data.die),
      apply: "consumable",
      refId: entry.id
    });
  }

  rolls.push({
    id: "event",
    group: "event",
    label: EVENT_ROLL.label,
    notation: EVENT_ROLL.notation
  });

  return rolls;
};

/** Baut das Anzeigemodell aus dem Charakterzustand und dem Regelwerk. */
export const buildCharacterView = (
  state: CharacterState,
  catalog: Ruleset
): CharacterView => {
  const total = capacity(state);
  const load = gearSetLoad(state.characterGear);

  const ranks = magicRanks(state);
  return {
    state,
    derived: {
      capacity: total,
      // Traglast kommt aus `gearSetLoad`; hier nur die Differenz.
      currentLoad: load,
      remainingLoad: total - load,
      magicRanks: ranks,
      kinTalent: kinTalentFor(catalog.talents, state.kin)?.name ?? null,
      castableSpells: availableSpells(catalog.spells, ranks).map(
        spell => spell.name
      ),
      learnableTalents: learnableTalents(
        catalog.talents,
        state.profession,
        state.advancedMode
      ).map(talent => talent.name)
    },
    rolls: buildRolls(state)
  };
};
