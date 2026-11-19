export type ResourceDie = "W6" | "W8" | "W10" | "W12";

export const RESOURCE_DICE: ResourceDie[] = ["W6", "W8", "W10", "W12"];

export interface Consumable {
  name: string;
  die: ResourceDie | null; // null = aufgebraucht
}

export const CONSUMABLE_TYPES = ["Nahrung", "Wasser", "Pfeile", "Fackeln"];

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
