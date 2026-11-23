import type { CharacterState } from "./character";
import type { Ruleset } from "./ruleset";
import { EVENT_ROLL, rollNotation } from "./roll";
import { armorRollNotation } from "./armor";
import { resourceRollNotation } from "./consumables";
import { weaponBonusDice } from "./weapons";
import { carryCapacity, packeselBonus } from "./load";
import { gearSetLoad } from "./gear";
import {
  kinTalentFor,
  learnableTalents,
  findTalent,
  talentArtifactDice
} from "./talents";
import { DISCIPLINE_TALENT, availableSpells, type Spell } from "./spells";

/** Gruppen, in die die Extension die Wurf-Buttons einsortiert. */
export type RollGroup =
  | "attribute"
  | "skill"
  | "weapon"
  | "armor"
  | "consumable"
  | "event"
  | "free";

/** Ein Artefaktwürfel-Typ mit Anzahl im Wurf-Dialog der Extension. */
export interface ArtifactParam {
  sides: number;
  dice: number;
}

/**
 * Parameter eines Wurfs. Die Extension zeigt sie im Dialog an, passt sie an und
 * schickt sie zurück; die App baut daraus die Notation und wertet aus.
 */
export type RollParams =
  | {
      kind: "check";
      label: string;
      attribute: string;
      attributeDice: number;
      skill?: string;
      skillDice?: number;
      weapon?: string;
      weaponDice?: number;
      artifacts: ArtifactParam[];
      /** Freier Wurf: alle Zähler frei, beliebig oft würfelbar. */
      free?: boolean;
    }
  | { kind: "armor"; armorIds: string[]; damage?: number }
  | { kind: "consumable"; refId: string }
  | { kind: "event" };

/** Vorberechneter Wurf-Button mit den Defaults für den Dialog. */
export interface RollButton {
  id: string;
  group: RollGroup;
  label: string;
  notation: string;
  params: RollParams;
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
    castableSpells: Spell[];
    spellDisciplines: string[];
    /** Talente, die der Charakter laut Regelwerk lernen darf (Namen). */
    learnableTalents: string[];
    /** Waffen des Charakters für die Waffenauswahl im Wurf-Dialog. */
    weaponOptions: { id: string; name: string; label: string; dice: number }[];
    /** Talente des Charakters, die Artefaktwürfel gewähren. */
    talentOptions: { name: string; label: string; die: number }[];
    /** Bonus der Traglast durch das Talent Packesel. */
    packeselBonus: number;
    /** Traglast je Reittier (Last und Kapazität). */
    mountLoads: { id: string; load: number; capacity: number }[];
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
const buildRolls = (state: CharacterState, catalog: Ruleset): RollButton[] => {
  const rolls: RollButton[] = [];
  const attributeNames = catalog.attributes.length
    ? catalog.attributes
    : Object.keys(state.attributes);

  for (const name of attributeNames) {
    if (!state.attributes[name]) continue;
    const dice = attributeDice(state, name);
    if (dice > 0) {
      rolls.push({
        id: `attribute:${name}`,
        group: "attribute",
        label: name,
        notation: rollNotation({ attributeDice: dice, attribute: name }),
        params: {
          kind: "check",
          label: name,
          attribute: name,
          attributeDice: dice,
          artifacts: []
        }
      });
    }
  }

  for (const skill of state.skills) {
    const dice = attributeDice(state, skill.attribute);
    const notation = rollNotation({
      attributeDice: dice,
      attribute: skill.attribute,
      skillDice: skill.value,
      skill: skill.name
    });
    if (notation) {
      rolls.push({
        id: `skill:${skill.name}`,
        group: "skill",
        label: `${skill.name} (${skill.attribute})`,
        notation,
        params: {
          kind: "check",
          label: `${skill.name} (${skill.attribute})`,
          attribute: skill.attribute,
          attributeDice: dice,
          skill: skill.name,
          skillDice: skill.value,
          artifacts: []
        }
      });
    }
  }

  for (const entry of state.characterGear.weapons) {
    const weapon = entry.data;
    const close = weapon.range === "Arm" || weapon.range === "Nah";
    const skillName = close ? "Nahkampf" : "Fernkampf";
    const skill = state.skills.find(row => row.name === skillName);
    const attribute = skill?.attribute ?? "Stärke";
    const dice = attributeDice(state, attribute);
    const notation = rollNotation({
      attributeDice: dice,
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
        notation,
        params: {
          kind: "check",
          label: weapon.name,
          attribute,
          attributeDice: dice,
          skill: skillName,
          skillDice: skill?.value ?? 0,
          weapon: weapon.name,
          weaponDice: weaponBonusDice(weapon.bonus),
          artifacts: []
        }
      });
    }
  }

  const equipped = state.characterGear.armor.filter(
    row => row.equipped && row.data.rating > 0
  );
  if (equipped.length > 0) {
    rolls.push({
      id: "armor",
      group: "armor",
      label: "Rüstungswurf",
      notation: armorRollNotation(equipped.map(row => row.data)),
      params: { kind: "armor", armorIds: equipped.map(row => row.id) }
    });
  }

  for (const entry of state.characterGear.consumables) {
    if (!entry.data.die) continue;
    rolls.push({
      id: `consumable:${entry.id}`,
      group: "consumable",
      label: `${entry.data.name} (${entry.data.die})`,
      notation: resourceRollNotation(entry.data.name, entry.data.die),
      params: { kind: "consumable", refId: entry.id }
    });
  }

  rolls.push({
    id: "event",
    group: "event",
    label: EVENT_ROLL.label,
    notation: EVENT_ROLL.notation,
    params: { kind: "event" }
  });

  rolls.push({
    id: "free",
    group: "free",
    label: "Freier Wurf",
    notation: "",
    params: {
      kind: "check",
      free: true,
      label: "",
      attribute: Object.keys(state.attributes)[0] ?? "Stärke",
      attributeDice: 0,
      skillDice: 0,
      weaponDice: 0,
      artifacts: []
    }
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
  const weaponOptions = state.characterGear.weapons.map(entry => ({
    id: entry.id,
    name: entry.data.name,
    label: `${entry.data.name} (${entry.data.bonus})`,
    dice: weaponBonusDice(entry.data.bonus)
  }));
  const talentOptions = state.talents.flatMap(row => {
    const talent = findTalent(catalog.talents, row.name);
    const die = talent ? talentArtifactDice(talent, row.level)[0] : undefined;
    return die ? [{ name: row.name, label: `${row.name} (W${die})`, die }] : [];
  });
  const mountLoads = state.mounts.map(mount => ({
    id: mount.id,
    load: gearSetLoad(mount.gear),
    capacity: carryCapacity(mount.strength.value)
  }));
  return {
    state,
    derived: {
      capacity: total,
      currentLoad: load,
      remainingLoad: total - load,
      magicRanks: ranks,
      kinTalent: kinTalentFor(catalog.talents, state.kin)?.name ?? null,
      castableSpells: availableSpells(catalog.spells, ranks),
      spellDisciplines: catalog.spellDisciplines,
      learnableTalents: learnableTalents(
        catalog.talents,
        state.profession,
        state.advancedMode
      ).map(talent => talent.name),
      packeselBonus: packeselBonus(
        state.talents.find(row => row.name === "Packesel")?.level ?? 0
      ),
      weaponOptions,
      talentOptions,
      mountLoads
    },
    rolls: buildRolls(state, catalog)
  };
};
