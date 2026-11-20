/** Würfelgruppen einer Probe: Attribut-, Fertigkeits- und Waffenwürfel. */
export interface RollDice {
  attributeDice: number;
  attribute: string;
  skillDice?: number | undefined;
  skill?: string | undefined;
  weaponDice?: number | undefined;
  weapon?: string | undefined;
}

const group = (dice: number, name: string) => `${dice}d6{${name}}#${name}`;

/**
 * Dice+-Notation `x d6{A}#A + y d6{F}#F + z d6{W}#W`.
 * Gruppen ohne Würfel entfallen.
 */
export const rollNotation = (roll: RollDice): string => {
  const parts: string[] = [];

  if (roll.attributeDice > 0)
    parts.push(group(roll.attributeDice, roll.attribute));
  if (roll.skill && (roll.skillDice ?? 0) > 0)
    parts.push(group(roll.skillDice ?? 0, roll.skill));
  if ((roll.weaponDice ?? 0) > 0)
    parts.push(group(roll.weaponDice ?? 0, roll.weapon ?? "Waffe"));

  return parts.join(" + ");
};
