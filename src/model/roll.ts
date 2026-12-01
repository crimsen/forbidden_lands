import type { DiceGroup } from "./bridge";
import type { Attribute } from "./index";

/** Artefaktwürfel: W8 machtvoll, W10 episch, W12 legendär. */
export type ArtifactDie = 8 | 10 | 12;

export const ARTIFACT_DICE: ArtifactDie[] = [8, 10, 12];

/** Kategorien der Artefaktwürfel (Spielerhandbuch S. 50). */
export const ARTIFACT_CATEGORY: Record<ArtifactDie, string> = {
  8: "Machtvoll",
  10: "Episch",
  12: "Legendär"
};

/** Ein Artefaktwürfel-Typ mit Anzahl; nutzt sich nie ab. */
export interface RollArtifact {
  sides: ArtifactDie;
  dice: number;
}

/** Ereigniswurf: Dice+ „T66" würfelt zwei W6 als Zehner und Einer (11–66). */
export const EVENT_ROLL = {
  notation: "T66 #Ereigniswurf",
  label: "Ereigniswurf"
};

/** Stellenwert eines Tabellenwurfs: erste Zahl Zehner, zweite Einer. */
export const tableRollValue = (digits: number[]): number =>
  digits.reduce((total, digit) => total * 10 + digit, 0);

/** Würfelgruppen einer Probe: Attribut-, Fertigkeits-, Waffen- und Artefaktwürfel. */
export interface RollDice {
  attributeDice: number;
  attribute: string;
  skillDice?: number | undefined;
  skill?: string | undefined;
  weaponDice?: number | undefined;
  weapon?: string | undefined;
  artifacts?: RollArtifact[] | undefined;
}

const group = (dice: number, marker: string, name: string, sides = 6) =>
  `${dice}d${sides}{${marker}}#${name}`;

/** Beschriftung für Dice+; Klammern, Komma und Rechenzeichen brechen die
 *  Notation (siehe erklaerungen/owlbear-bridge.md), z. B. "Helm, offen". */
export const diceLabel = (name: string): string =>
  name
    .replace(/[+\-*/,()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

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

  for (const artifact of [...(roll.artifacts ?? [])].sort(
    (a, b) => a.sides - b.sides
  )) {
    if (artifact.dice <= 0) continue;
    const name = `W${artifact.sides}`;
    parts.push(group(artifact.dice, name, `Artefakt ${name}`, artifact.sides));
  }

  return parts.join(" + ");
};

/**
 * Erfolge eines Würfels: ab 6 einer, jeder weitere gerade Wert einen mehr.
 * Damit stimmt die Artefakt-Tabelle (W8: 8 → 2, W10: 10 → 3, W12: 12 → 4).
 */
export const dieSuccesses = (value: number): number =>
  value >= 6 ? 1 + Math.floor((value - 6) / 2) : 0;

/** Erfolge einer Gruppe. */
export const groupSuccesses = (group: DiceGroup): number =>
  group.dice.reduce((total, die) => total + dieSuccesses(die.value), 0);

/** Erfolge über alle Gruppen — Basis-, Fertigkeits-, Waffen- und Artefaktwürfel. */
export const countSuccesses = (groups: DiceGroup[]): number =>
  groups.reduce((sum, group) => sum + groupSuccesses(group), 0);

/** Artefaktwürfel erkennt man am Marker aus der Notation (W8, W10, W12). */
export const isArtifactGroup = (group: DiceGroup): boolean =>
  ARTIFACT_DICE.some(sides => group.diceModel === `W${sides}`);

/** Einsen in der Gruppe mit dieser Beschriftung (Attributschaden, Banes). */
export const groupBanes = (groups: DiceGroup[], description: string): number =>
  groups
    .filter(group => group.description === description)
    .reduce(
      (sum, group) => sum + group.dice.filter(die => die.value === 1).length,
      0
    );

/** Einsen in der Attributgruppe; lösen beim Strapazieren Schaden aus. */
export const attributeFailures = (
  groups: DiceGroup[],
  attribute: string
): number => groupBanes(groups, attribute);

/**
 * Hausregel: Beim Strapazieren bleiben 1en und Erfolge (≥6) stehen; nur der
 * Rest (2–5) wird neu gewürfelt. Neue Erfolge kommen zu den alten dazu.
 */
export const isKeptOnPush = (value: number): boolean =>
  value === 1 || value >= 6;

/** Die behaltenen Würfel eines Ergebnisses (1en und Erfolge). */
export const keptOnPush = (groups: DiceGroup[]): DiceGroup[] =>
  groups
    .map(group => ({
      ...group,
      dice: group.dice.filter(die => isKeptOnPush(die.value))
    }))
    .filter(group => group.dice.length > 0);

/** Dice+-Notation der beim Strapazieren neu zu würfelnden Würfel (der Rest). */
export const pushNotation = (groups: DiceGroup[]): string =>
  groups
    .map(group => {
      const reroll = group.dice.filter(die => !isKeptOnPush(die.value)).length;
      if (reroll <= 0) return "";
      const sides = group.diceType ?? "d6";
      return `${reroll}${sides}#${diceLabel(group.description ?? "Würfel")}`;
    })
    .filter(part => part.length > 0)
    .join(" + ");

/** Schaden auf ein Attribut; mehr als der Attributwert geht nicht. */
export const applyAttributeDamage = (
  attribute: Attribute,
  damage: number
): void => {
  attribute.health = Math.min(attribute.value, attribute.health + damage);
};
