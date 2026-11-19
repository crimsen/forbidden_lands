export type AttributeName =
  | "Stärke"
  | "Geschicklichkeit"
  | "Verstand"
  | "Empathie";

export interface Attribute {
  value: number;
  health: number;
}

export interface Appearance {
  face: string;
  body: string;
  clothing: string;
}

export const KIN_OPTIONS = [
  "Menschen",
  "Elfen",
  "Halbelfen",
  "Zwerge",
  "Halblinge",
  "Wolfsmensch",
  "Orks",
  "Goblins"
];

export const PROFESSION_OPTIONS = [
  "Druide",
  "Kämpfer",
  "Jäger",
  "Barde",
  "Händler",
  "Reiter",
  "Schurke",
  "Zauberer"
];
