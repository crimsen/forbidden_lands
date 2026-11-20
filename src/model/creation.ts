import { ATTRIBUTES, type Appearance } from "./index";
import { WEAPONS, type Weapon } from "./weapons";
import type { ArmorItem } from "./armor";
import type { GearItem, Rarity } from "./items";
import type { ResourceDie } from "./consumables";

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
  professionTalentLevel: number,
  general: TalentChoice[]
): string[] => {
  const violations: string[] = [];

  if (professionTalentLevel < 1) violations.push("Kein Berufstalent gewählt.");

  const step = ageStep(age);
  // Das Berufstalent startet auf Stufe 1; jede weitere Stufe kostet Punkte.
  const used =
    general.reduce((sum, choice) => sum + choice.level, 0) +
    Math.max(0, professionTalentLevel - 1);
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
  /** Berufstalent; leer = keines. */
  professionTalent: string;
  /** Startstufe des Berufstaltents (1 oder 2). */
  professionTalentLevel: number;
  generalTalents: TalentChoice[];
  pride: string;
  darkSecret: string;
  appearance: Appearance;
  reputation: number;
  advancedMode: boolean;
  equipment: EquipmentSetup;
}

// --- Regeln der Schritte --------------------------------------------------

export const WIZARD_STEPS = [
  "Volk",
  "Beruf",
  "Alter",
  "Attribute",
  "Fertigkeiten",
  "Talente",
  "Stolz & Geheimnis",
  "Ausrüstung",
  "Erscheinung & Name"
] as const;

export type WizardStep = (typeof WIZARD_STEPS)[number];

/** Kurzfassung der Regeln je Schritt, aus dem Quelldokument abgeleitet. */
export const STEP_RULES: Record<WizardStep, string[]> = {
  Volk: [
    "Acht Völker stehen zur Wahl; das Volk bestimmt Hauptattribut, Volkstalent und die Altersgrenzen.",
    "Das Volkstalent ist angeboren und nicht austauschbar — es hat nur eine Stufe.",
    "Die typischen Berufe eines Volkes sind Empfehlungen, keine Einschränkungen."
  ],
  Beruf: [
    "Der Beruf legt Hauptattribut, fünf zugehörige Fertigkeiten, Berufstalente und die Startausrüstung fest.",
    "Jeder Beruf ist unabhängig vom Volk wählbar.",
    "Nur die Berufsfertigkeiten dürfen bei der Erschaffung bis Stufe 3 steigen, alle anderen bis Stufe 1."
  ],
  Alter: [
    "Jung: 15 Attributpunkte, 8 Fertigkeitspunkte, 1 allgemeines Talent, Reputation 0.",
    "Erwachsen: 14 Attributpunkte, 10 Fertigkeitspunkte, 2 allgemeine Talente, Reputation 1.",
    "Alt: 13 Attributpunkte, 12 Fertigkeitspunkte, 3 allgemeine Talente, Reputation 2.",
    "Elfen gelten spieltechnisch immer als erwachsen."
  ],
  Attribute: [
    "Mindestens 2 Punkte pro Attribut, normalerweise höchstens 4.",
    "Ein Hauptattribut von Volk oder Beruf darf 5 Punkte erhalten.",
    "Ist es das Hauptattribut von Volk und Beruf zugleich, sind 6 Punkte erlaubt.",
    "Die Attributpunkte des Alters müssen genau aufgebraucht werden."
  ],
  Fertigkeiten: [
    "Eine Berufsfertigkeit darf bei der Erschaffung bis Stufe 3 steigen, jede andere höchstens bis Stufe 1.",
    "Eine Fertigkeit ohne Stufe ist trotzdem nutzbar — dann zählen nur Attribut und Ausrüstung.",
    "Die Zahl der Fertigkeitspunkte richtet sich nach dem Alter."
  ],
  Talente: [
    "Jeder Charakter erhält ein Volkstalent, ein Berufstalent seiner Wahl und allgemeine Talente nach Alter.",
    "Berufstalente anderer Berufe sind ausgeschlossen; magische nur für Druiden und Zauberer.",
    "Ein allgemeines Starttalent darf geopfert werden, um ein anderes mit Stufe 2 statt 1 zu beginnen."
  ],
  "Stolz & Geheimnis": [
    "Jeder Charakter besitzt einen Stolz und ein Dunkles Geheimnis.",
    "Es gibt je drei berufliche Vorschläge; sie stehen nicht in der Regelquelle, daher hier Freitext.",
    "Der Stolz gibt einmal pro Sitzung einen zusätzlichen W12, wenn ein relevanter Wurf scheitert."
  ],
  Ausrüstung: [
    "Du erhältst die Startausrüstung deines Berufs, dazu immer einen Rucksack und einen Wasserschlauch.",
    "Eine Waffe deiner Wahl stammt aus der Waffentabelle.",
    "Seltene Gegenstände sind bei der Startausrüstung ausgeschlossen.",
    "Vorräte (Nahrung, Wasser, Pfeile) werden als Ressourcenwürfel geführt, nicht als einzelne Gegenstände.",
    "10 Kupfer = 1 Silber, 10 Silber = 1 Gold."
  ],
  "Erscheinung & Name": [
    "Beschreibe Gesicht, Körper und Kleidung; es gibt keine festen Werte oder Einschränkungen.",
    "Der Name ist frei wählbar — aus der Namensliste des Volkes oder selbst erfunden, ein Spitzname ist möglich."
  ]
};

// --- Startausrüstung ------------------------------------------------------

export type MoneyDie = "W6" | "W8" | "W12";

/** „Einhandwaffe nach Wahl" — alle Waffen mit Griff 1H. */
export const ONE_HANDED_WEAPONS: string[] = WEAPONS.filter(
  weapon => weapon.grip === "1H"
).map(weapon => weapon.name);

/** Immer zusätzlich zur Startausrüstung des Berufs. */
export const ALWAYS_GRANTED_ITEMS = ["Rucksack", "Wasserschlauch"];

export interface GearRequirement {
  kind: "weapon" | "armor" | "item" | "mount";
  /** Genau eines dieser Katalogeinträge wählen. */
  options?: string[];
  /** Freie Wahl aus dem Katalog; so viele Gegenstände. */
  count?: number;
  /** Erläuterung, wenn die Quelle anders formuliert als der Katalog. */
  note?: string;
}

export interface ProfessionGear {
  moneyDie: MoneyDie;
  requirements: GearRequirement[];
  supplies: { name: string; die: ResourceDie }[];
}

export const PROFESSION_START_GEAR: Record<string, ProfessionGear> = {
  Druide: {
    moneyDie: "W6",
    requirements: [
      { kind: "weapon", options: ["Kampfstab", "Messer"] },
      { kind: "item", count: 1 }
    ],
    supplies: [
      { name: "Nahrung", die: "W8" },
      { name: "Wasser", die: "W8" }
    ]
  },
  Kämpfer: {
    moneyDie: "W6",
    requirements: [
      {
        kind: "weapon",
        options: ONE_HANDED_WEAPONS,
        note: "Einhandwaffe nach Wahl"
      },
      { kind: "armor", options: ["Verstärkte Lederrüstung"] },
      { kind: "item", count: 1 }
    ],
    supplies: [
      { name: "Nahrung", die: "W8" },
      { name: "Wasser", die: "W6" }
    ]
  },
  Jäger: {
    moneyDie: "W6",
    requirements: [
      {
        kind: "weapon",
        options: ["Kurzbogen", "Langbogen", "Schleuder"],
        note: "Bogen oder Schleuder"
      },
      { kind: "item", count: 2 }
    ],
    supplies: [
      { name: "Nahrung", die: "W8" },
      { name: "Wasser", die: "W6" },
      { name: "Pfeile", die: "W10" }
    ]
  },
  Barde: {
    moneyDie: "W8",
    requirements: [
      {
        kind: "item",
        options: ["Leier", "Flöte"],
        note: "Laute oder Flöte (Laute → Leier im Katalog)"
      },
      { kind: "weapon", options: ["Messer"] },
      { kind: "item", count: 1 }
    ],
    supplies: [
      { name: "Nahrung", die: "W8" },
      { name: "Wasser", die: "W6" }
    ]
  },
  Händler: {
    moneyDie: "W12",
    requirements: [
      { kind: "weapon", options: ["Messer"] },
      { kind: "item", count: 3 }
    ],
    supplies: [
      { name: "Nahrung", die: "W8" },
      { name: "Wasser", die: "W8" }
    ]
  },
  Reiter: {
    moneyDie: "W6",
    requirements: [
      { kind: "mount", options: ["Reitpferd"] },
      { kind: "weapon", options: ["Speer", "Handaxt"] },
      { kind: "weapon", options: ["Kurzbogen", "Schleuder"] },
      { kind: "item", count: 1 }
    ],
    supplies: [
      { name: "Nahrung", die: "W8" },
      { name: "Wasser", die: "W8" },
      { name: "Pfeile", die: "W10" }
    ]
  },
  Schurke: {
    moneyDie: "W8",
    requirements: [
      { kind: "weapon", options: ["Messer"] },
      { kind: "item", count: 2 }
    ],
    supplies: [
      { name: "Nahrung", die: "W8" },
      { name: "Wasser", die: "W6" }
    ]
  },
  Zauberer: {
    moneyDie: "W8",
    requirements: [
      {
        kind: "weapon",
        options: ["Kampfstab", "Messer"],
        note: "Stab oder Messer (Stab → Kampfstab im Katalog)"
      },
      { kind: "item", count: 1 }
    ],
    supplies: [
      { name: "Nahrung", die: "W6" },
      { name: "Wasser", die: "W8" }
    ]
  }
};

export const professionGear = (
  profession: string
): ProfessionGear | undefined => PROFESSION_START_GEAR[profession];

const PRICE_UNITS: Record<string, number> = {
  Kupfer: 1,
  Silber: 10,
  Gold: 100
};

/** Rohpreis der Handelswarenliste ("12 Kupfer", "2 Silber", "1 Gold") → Kupfermünzen. */
export const parsePriceCopper = (price: string): number => {
  const match = /^(\d+)\s*(Kupfer|Silber|Gold)$/.exec(price.trim());
  if (!match) return 0;
  return Number(match[1]) * (PRICE_UNITS[match[2] ?? ""] ?? 0);
};

/** Seltene Gegenstände sind bei der Startausrüstung ausgeschlossen. */
export const isPurchasable = (
  rarity: Rarity | undefined,
  allowRare: boolean
): boolean => allowRare || rarity !== "Selten";

export interface EquipmentPurchase {
  kind: "weapon" | "armor" | "item";
  name: string;
}

/** Ergebnis des Ausrüstungsschritts. */
export interface EquipmentSetup {
  /** Vom Spieler gewürfeltes Startgeld in Silber. */
  rolledSilver: number;
  /** Gratis erhaltene Startausrüstung. */
  granted: EquipmentPurchase[];
  /** Zugekauft; der Preis wird vom Startgeld abgezogen. */
  bought: EquipmentPurchase[];
  /** Startvorräte als Ressourcenwürfel. */
  supplies: { name: string; die: ResourceDie }[];
  /** Reittier aus der Startausrüstung; leer = keines. */
  mount: string;
}

/** Die für die Startausrüstung relevanten Katalogteile. */
export interface GearCatalog {
  weapons: Weapon[];
  armor: ArmorItem[];
  items: GearItem[];
}

/** Kaufpreis in Kupfer: Waffen/Rüstung stehen in Silber, Handelswaren als Rohpreis. */
export const purchaseCostCopper = (
  purchase: EquipmentPurchase,
  catalog: GearCatalog
): number => {
  if (purchase.kind === "weapon") {
    const weapon = catalog.weapons.find(entry => entry.name === purchase.name);
    return (weapon?.price ?? 0) * 10;
  }
  if (purchase.kind === "armor") {
    const armor = catalog.armor.find(entry => entry.name === purchase.name);
    return (armor?.price ?? 0) * 10;
  }
  const item = catalog.items.find(entry => entry.name === purchase.name);
  return item ? parsePriceCopper(item.price) : 0;
};
