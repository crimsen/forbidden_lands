import { ATTRIBUTES, type Appearance } from "./index";

/**
 * Regeln der Charaktererschaffung aus `game_logic/character_erstellung_*.md`.
 * Die Prüfungen liefern immer eine Liste von Verstößen — der Wizard entscheidet,
 * ob sie blockieren (Standard) oder nur warnen (Advanced-Modus).
 */

export type AgeCategory = "Jung" | "Erwachsen" | "Alt";

export const AGE_CATEGORIES: AgeCategory[] = ["Jung", "Erwachsen", "Alt"];

/** Hauptattribut je Volk. Fehlende Werte im Quelldokument wurden vom Nutzer ergänzt. */
export const KIN_ATTRIBUTES: Record<string, string> = {
  Menschen: "Empathie",
  Elfen: "Geschicklichkeit",
  Halbelfen: "Verstand",
  Zwerge: "Stärke",
  Halblinge: "Empathie",
  Wolfsmenschen: "Geschicklichkeit",
  Orks: "Stärke",
  Goblins: "Geschicklichkeit"
};

export interface AgeRange {
  young: string;
  grown: string;
  old: string;
}

/** Altersgrenzen je Volk in Jahren; Elfen altern spieltechnisch nicht. */
export const KIN_AGE_RANGES: Record<string, AgeRange> = {
  Menschen: { young: "16–25", grown: "26–50", old: "51+" },
  Elfen: { young: "–", grown: "Immer erwachsen", old: "–" },
  Halbelfen: { young: "16–30", grown: "31–100", old: "101+" },
  Zwerge: { young: "20–40", grown: "41–80", old: "81+" },
  Halblinge: { young: "16–25", grown: "26–60", old: "61+" },
  Wolfsmenschen: { young: "13–20", grown: "21–40", old: "41+" },
  Orks: { young: "13–20", grown: "21–45", old: "46+" },
  Goblins: { young: "16–25", grown: "26–60", old: "61+" }
};

export interface AgeStep {
  attributePoints: number;
  skillPoints: number;
  generalTalentPoints: number;
  reputation: number;
}

export const AGE_STEPS: Record<AgeCategory, AgeStep> = {
  Jung: {
    attributePoints: 15,
    skillPoints: 8,
    generalTalentPoints: 1,
    reputation: 0
  },
  Erwachsen: {
    attributePoints: 14,
    skillPoints: 10,
    generalTalentPoints: 2,
    reputation: 1
  },
  Alt: {
    attributePoints: 13,
    skillPoints: 12,
    generalTalentPoints: 3,
    reputation: 2
  }
};

/** Elfen gelten immer als erwachsen. */
export const ageOptionsFor = (kin: string): AgeCategory[] =>
  kin === "Elfen" ? ["Erwachsen"] : AGE_CATEGORIES;

export const ageStep = (age: AgeCategory | ""): AgeStep | undefined =>
  age ? AGE_STEPS[age] : undefined;

export const startingReputation = (age: AgeCategory | ""): number =>
  ageStep(age)?.reputation ?? 0;

export interface Profession {
  name: string;
  attribute: string;
  skills: string[];
}

export const PROFESSIONS: Profession[] = [
  {
    name: "Druide",
    attribute: "Verstand",
    skills: ["Ausdauer", "Überleben", "Menschenkenntnis", "Heilen", "Tierkunde"]
  },
  {
    name: "Kämpfer",
    attribute: "Stärke",
    skills: ["Kraft", "Ausdauer", "Nahkampf", "Handwerk", "Bewegen"]
  },
  {
    name: "Jäger",
    attribute: "Geschicklichkeit",
    skills: [
      "Heimlichkeit",
      "Bewegen",
      "Fernkampf",
      "Auskundschaften",
      "Überleben"
    ]
  },
  {
    name: "Barde",
    attribute: "Empathie",
    skills: [
      "Wissen",
      "Menschenkenntnis",
      "Manipulation",
      "Darbietung",
      "Heilen"
    ]
  },
  {
    name: "Händler",
    attribute: "Empathie",
    skills: [
      "Handwerk",
      "Fingerfertigkeit",
      "Auskundschaften",
      "Menschenkenntnis",
      "Manipulation"
    ]
  },
  {
    name: "Reiter",
    attribute: "Geschicklichkeit",
    skills: ["Ausdauer", "Nahkampf", "Fernkampf", "Überleben", "Tierkunde"]
  },
  {
    name: "Schurke",
    attribute: "Geschicklichkeit",
    skills: [
      "Nahkampf",
      "Heimlichkeit",
      "Fingerfertigkeit",
      "Bewegen",
      "Manipulation"
    ]
  },
  {
    name: "Zauberer",
    attribute: "Verstand",
    skills: [
      "Handwerk",
      "Fingerfertigkeit",
      "Wissen",
      "Menschenkenntnis",
      "Manipulation"
    ]
  }
];

export const findProfession = (name: string): Profession | undefined =>
  PROFESSIONS.find(profession => profession.name === name);

/** Die fünf Berufsfertigkeiten; leer ohne Beruf. */
export const professionSkills = (profession: string): string[] =>
  findProfession(profession)?.skills ?? [];

export const ATTRIBUTE_MIN = 2;

/** Obergrenze eines Attributs bei der Erschaffung: 4, 5 bei Hauptattribut, 6 bei beiden. */
export const attributeCap = (
  kin: string,
  profession: string,
  attribute: string
): number => {
  const isKinMain = KIN_ATTRIBUTES[kin] === attribute;
  const isProfessionMain = findProfession(profession)?.attribute === attribute;
  if (isKinMain && isProfessionMain) return 6;
  if (isKinMain || isProfessionMain) return 5;
  return 4;
};

/** Berufsfertigkeiten dürfen höher starten als alle anderen. */
export const SKILL_CAP_PROFESSION = 3;
export const SKILL_CAP_OTHER = 1;

export const skillCap = (profession: string, skill: string): number =>
  professionSkills(profession).includes(skill)
    ? SKILL_CAP_PROFESSION
    : SKILL_CAP_OTHER;

/** Höchste Startstufe eines beliebigen Talents. */
export const MAX_START_TALENT_LEVEL = 2;

export interface TalentChoice {
  name: string;
  level: number;
}

const formatPoints = (used: number, total: number, label: string): string[] => {
  const diff = total - used;
  if (diff > 0) return [`${used} von ${total} ${label} — ${diff} übrig.`];
  if (diff < 0) return [`${used} von ${total} ${label} — ${-diff} zu viel.`];
  return [];
};

export const attributeViolations = (
  kin: string,
  profession: string,
  age: AgeCategory | "",
  values: Record<string, number>
): string[] => {
  const violations: string[] = [];

  for (const name of ATTRIBUTES) {
    const value = values[name] ?? 0;
    const cap = attributeCap(kin, profession, name);
    if (value < ATTRIBUTE_MIN) {
      violations.push(`${name}: ${value} — mindestens ${ATTRIBUTE_MIN}.`);
    } else if (value > cap) {
      violations.push(`${name}: ${value} — höchstens ${cap}.`);
    }
  }

  const step = ageStep(age);
  if (step) {
    const used = ATTRIBUTES.reduce((sum, name) => sum + (values[name] ?? 0), 0);
    violations.push(...formatPoints(used, step.attributePoints, "Punkten"));
  }

  return violations;
};

export const skillViolations = (
  profession: string,
  age: AgeCategory | "",
  values: Record<string, number>
): string[] => {
  const violations: string[] = [];

  for (const [skill, value] of Object.entries(values)) {
    if (value <= 0) continue;
    const cap = skillCap(profession, skill);
    if (value > cap) {
      violations.push(`${skill}: ${value} — höchstens ${cap}.`);
    }
  }

  const step = ageStep(age);
  if (step) {
    const used = Object.values(values).reduce((sum, value) => sum + value, 0);
    violations.push(
      ...formatPoints(used, step.skillPoints, "Fertigkeitspunkten")
    );
  }

  return violations;
};

export const talentViolations = (
  age: AgeCategory | "",
  hasProfessionTalent: boolean,
  general: TalentChoice[]
): string[] => {
  const violations: string[] = [];

  if (!hasProfessionTalent) violations.push("Kein Berufstalent gewählt.");

  const step = ageStep(age);
  const used = general.reduce((sum, choice) => sum + choice.level, 0);
  if (step) {
    violations.push(
      ...formatPoints(
        used,
        step.generalTalentPoints,
        "allgemeinen Talentpunkten"
      )
    );
  }

  for (const choice of general) {
    if (choice.level > MAX_START_TALENT_LEVEL) {
      violations.push(
        `${choice.name}: Stufe ${choice.level} — höchstens ${MAX_START_TALENT_LEVEL}.`
      );
    }
  }

  return violations;
};

/** Volk, Beruf und Alter sind Pflicht (Name prüft der Wizard zusätzlich). */
export const requiredViolations = (
  kin: string,
  profession: string,
  age: AgeCategory | ""
): string[] => {
  const violations: string[] = [];
  if (!kin) violations.push("Kein Volk gewählt.");
  if (!profession) violations.push("Kein Beruf gewählt.");
  if (!age) violations.push("Kein Alter gewählt.");
  return violations;
};

/** Ergebnis des Wizards — die bei der Erschaffung gesetzten Werte. */
export interface CharacterSetup {
  name: string;
  kin: string;
  profession: string;
  attributes: Record<string, number>;
  skills: Record<string, number>;
  /** Berufstalent auf Stufe 1; leer = keines. */
  professionTalent: string;
  generalTalents: TalentChoice[];
  pride: string;
  darkSecret: string;
  appearance: Appearance;
  reputation: number;
  advancedMode: boolean;
}
