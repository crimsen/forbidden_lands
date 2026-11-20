import type { DiceGroup } from "./bridge";
import type { Attribute } from "./index";

/** Würfelgruppen einer Probe: Attribut-, Fertigkeits- und Waffenwürfel. */
export interface RollDice {
  attributeDice: number;
  attribute: string;
  skillDice?: number | undefined;
  skill?: string | undefined;
  weaponDice?: number | undefined;
  weapon?: string | undefined;
}

const group = (dice: number, marker: string, name: string) =>
  `${dice}d6{${marker}}#${name}`;

/**
 * Dice+-Notation `x d6{A}#Name + y d6{F}#Name + z d6{W}#Name`, wobei der Marker
 * in den Klammern die Würfelart festhält: A = Attribut, F = Fertigkeit,
 * W = Waffe. Gruppen ohne Würfel entfallen.
 */
export const rollNotation = (roll: RollDice): string => {
  const parts: string[] = [];

  if (roll.attributeDice > 0)
    parts.push(group(roll.attributeDice, "A", roll.attribute));
  if (roll.skill && (roll.skillDice ?? 0) > 0)
    parts.push(group(roll.skillDice ?? 0, "F", roll.skill));
  if ((roll.weaponDice ?? 0) > 0)
    parts.push(group(roll.weaponDice ?? 0, "W", roll.weapon ?? "Waffe"));

  return parts.join(" + ");
};

/** Erfolge sind Sechsen, gezählt über alle Gruppen (auch Waffenwürfel). */
export const countSuccesses = (groups: DiceGroup[]): number =>
  groups.reduce(
    (sum, group) => sum + group.dice.filter(die => die.value === 6).length,
    0
  );

/** Einsen in der Attributgruppe; lösen beim Strapazieren Schaden aus. */
export const attributeFailures = (
  groups: DiceGroup[],
  attribute: string
): number =>
  groups
    .filter(group => group.description === attribute)
    .reduce(
      (sum, group) => sum + group.dice.filter(die => die.value === 1).length,
      0
    );

/** Schaden auf ein Attribut; mehr als der Attributwert geht nicht. */
export const applyAttributeDamage = (
  attribute: Attribute,
  damage: number
): void => {
  attribute.health = Math.min(attribute.value, attribute.health + damage);
};
