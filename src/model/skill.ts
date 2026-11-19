import type { AttributeName } from "./index";

export type SkillAttribute = AttributeName;

export interface Skill {
  name: string;
  attribute: SkillAttribute;
  value: number;
}

/** Wert plus noch nicht bestätigte Steigerung. */
export interface SkillRow extends Skill {
  draft: number;
}

/** Kosten, um eine Fertigkeit auf `newValue` zu steigern. */
export const skillRaiseCost = (newValue: number) => newValue * 5;

/** Kumulierte Kosten von `from` (exklusiv) bis `to` (inklusive). */
export const skillRaiseTotal = (from: number, to: number) => {
  let total = 0;
  for (let value = from + 1; value <= to; value++) {
    total += skillRaiseCost(value);
  }
  return total;
};

// Platzhalter-Startwerte (0) — echte Startwerte stehen noch nicht fest.
export const SKILLS: Skill[] = [
  { name: "Kraft", attribute: "Stärke", value: 0 },
  { name: "Ausdauer", attribute: "Stärke", value: 0 },
  { name: "Nahkampf", attribute: "Stärke", value: 0 },
  { name: "Handwerk", attribute: "Stärke", value: 0 },
  { name: "Heimlichkeit", attribute: "Geschicklichkeit", value: 0 },
  { name: "Fingerfertigkeit", attribute: "Geschicklichkeit", value: 0 },
  { name: "Bewegen", attribute: "Geschicklichkeit", value: 0 },
  { name: "Fernkampf", attribute: "Geschicklichkeit", value: 0 },
  { name: "Auskundschaften", attribute: "Verstand", value: 0 },
  { name: "Wissen", attribute: "Verstand", value: 0 },
  { name: "Überleben", attribute: "Verstand", value: 0 },
  { name: "Menschenkenntnis", attribute: "Verstand", value: 0 },
  { name: "Manipulation", attribute: "Empathie", value: 0 },
  { name: "Darbietung", attribute: "Empathie", value: 0 },
  { name: "Heilen", attribute: "Empathie", value: 0 },
  { name: "Tierkunde", attribute: "Empathie", value: 0 }
];
