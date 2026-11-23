export type ResourceDie = "W6" | "W8" | "W10" | "W12";

export const RESOURCE_DICE: ResourceDie[] = ["W6", "W8", "W10", "W12"];

export interface Consumable {
  name: string;
  die: ResourceDie | null; // null = aufgebraucht
}

/** Immer sichtbar (mit +/-). */
export const FIXED_CONSUMABLES = ["Nahrung", "Wasser"];

/** Ausrüstungs-Item, das zu einem Verbrauchsgut gehört (sonst null).
 *  Pfeile tragen ihre Sorte im Namen: "Pfeile, Holzspitze". */
export const consumableForItem = (name: string): string | null => {
  if (name.startsWith("Pfeile,")) {
    const type = name.slice("Pfeile,".length).trim();
    return type ? `Pfeile (${type})` : "Pfeile";
  }
  if (name.startsWith("Fackeln")) return "Fackeln";
  return null;
};

/** Eine Einheit hinzufügen: eine Stufe hoch (null → W6, W12 bleibt W12). */
export const upgradeDie = (die: ResourceDie | null): ResourceDie | null => {
  if (die === null) return "W6";
  const index = RESOURCE_DICE.indexOf(die);
  return RESOURCE_DICE[Math.min(index + 1, RESOURCE_DICE.length - 1)] ?? die;
};

/** Verwendung mit 1–2: eine Stufe runter (W6 → aufgebraucht). */
export const downgradeDie = (die: ResourceDie | null): ResourceDie | null => {
  if (die === null) return null;
  const index = RESOURCE_DICE.indexOf(die);
  return index <= 0 ? null : (RESOURCE_DICE[index - 1] ?? null);
};

/** Augenzahl der Würfelart: W6 → 6, W12 → 12. */
export const resourceDieSides = (die: ResourceDie): number =>
  Number(die.slice(1));

/** Ressourcenwürfel nach einer Verwendung: bei 1 oder 2 eine Stufe runter. */
export const applyConsumableUse = (
  die: ResourceDie | null,
  value: number
): ResourceDie | null => (value <= 2 ? downgradeDie(die) : die);

/** Beschriftung für Dice+; Klammern und Rechenzeichen brechen die Notation
 *  (siehe erklaerungen/owlbear-bridge.md), z. B. "Pfeile (Holzspitze)". */
const diceLabel = (name: string): string =>
  name
    .replace(/[+\-*/,()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Dice+-Notation eines Ressourcenwurfs, z. B. `1d8{R}#Pfeile Holzspitze`. */
export const resourceRollNotation = (name: string, die: ResourceDie): string =>
  `1d${resourceDieSides(die)}{R}#${diceLabel(name)}`;
