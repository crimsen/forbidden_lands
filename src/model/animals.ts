import type { Rarity } from "./items";

export interface Animal {
  name: string;
  strength: number;
  agility: number;
  skills: string;
  movement: number;
  attack: string;
  damage: string;
  /** Nur reitfähige Tiere dürfen als Reittier genutzt werden. */
  rideable: boolean;
  /** Wirkung/Anmerkung aus der Handelswarenliste. */
  description: string;
  /** Kaufpreis aus der Handelswarenliste; fehlt bei Wildtieren. */
  price?: string;
  rarity?: Rarity;
}

export const ANIMALS: Animal[] = [
  {
    name: "Bär",
    strength: 6,
    agility: 2,
    skills: "Nahkampf 3, Auskundschaften 3",
    movement: 1,
    attack: "Pranke",
    damage: "2 Schnittwunde",
    rideable: true,
    description: ""
  },
  {
    name: "Wolf",
    strength: 4,
    agility: 4,
    skills: "Bewegen 3, Nahkampf 3, Auskundschaften 5",
    movement: 2,
    attack: "Biss",
    damage: "1 Schnittwunde",
    rideable: true,
    description: ""
  },
  {
    name: "Fuchs",
    strength: 2,
    agility: 4,
    skills: "Bewegen 2, Nahkampf 2, Auskundschaften 4",
    movement: 1,
    attack: "Biss",
    damage: "1 Schnittwunde",
    rideable: true,
    description: ""
  },
  {
    name: "Hirsch",
    strength: 3,
    agility: 4,
    skills: "Bewegen 4, Auskundschaften 4",
    movement: 2,
    attack: "Hörner",
    damage: "1 stumpfer Schlag",
    rideable: true,
    description: ""
  },
  {
    name: "Wildschwein",
    strength: 4,
    agility: 2,
    skills: "Nahkampf 3, Auskundschaften 3",
    movement: 1,
    attack: "Hauer",
    damage: "1 stumpfer Schlag",
    rideable: true,
    description: ""
  },
  {
    name: "Reitpferd",
    strength: 5,
    agility: 4,
    skills: "Bewegen 2, Auskundschaften 3",
    movement: 2,
    attack: "Tritt",
    damage: "1 stumpfer Schlag",
    rideable: true,
    description:
      "Die Spielwerte finden sich auf Seite 126 im Spielleiter-Handbuch.",
    price: "2 Gold",
    rarity: "Unüblich"
  },
  {
    name: "Schlachtross",
    strength: 6,
    agility: 5,
    skills: "Bewegen 3, Nahkampf 2, Auskundschaften 3",
    movement: 2,
    attack: "Tritt",
    damage: "1 stumpfer Schlag",
    rideable: true,
    description:
      "Die Spielwerte finden sich auf Seite 126 im Spielleiter-Handbuch.",
    price: "8 Gold",
    rarity: "Selten"
  },
  {
    name: "Esel",
    strength: 3,
    agility: 3,
    skills: "Bewegen 2, Ausdauer 2, Auskundschaften 3",
    movement: 2,
    attack: "Tritt",
    damage: "1 stumpfer Schlag",
    rideable: true,
    description:
      "Die Spielwerte finden sich auf Seite 126 im Spielleiter-Handbuch.",
    price: "6 Silber",
    rarity: "Häufig"
  },
  {
    name: "Canidischer Kriegshund",
    strength: 5,
    agility: 3,
    skills: "Bewegen 2, Nahkampf 3, Auskundschaften 3",
    movement: 2,
    attack: "Biss",
    damage: "1 Schnittwunde",
    rideable: true,
    description: ""
  },
  {
    name: "Krokodil",
    strength: 4,
    agility: 2,
    skills: "Nahkampf 3, Auskundschaften 3",
    movement: 1,
    attack: "Biss",
    damage: "2 Schnittwunden",
    rideable: true,
    description: ""
  },

  // Nur in der Handelswarenliste; die Quelle nennt keine Spielwerte.
  // Platzhalter, bis Werte bestätigt sind.
  {
    name: "Wachhund",
    strength: 0,
    agility: 0,
    skills: "",
    movement: 0,
    attack: "",
    damage: "",
    rideable: true,
    description:
      "Die Spielwerte finden sich auf Seite 127 im Spielleiter-Handbuch.",
    price: "4 Silber",
    rarity: "Häufig"
  },
  {
    name: "Schwein",
    strength: 0,
    agility: 0,
    skills: "",
    movement: 0,
    attack: "",
    damage: "",
    rideable: true,
    description: "Ergibt beim Schlachten 6 Einheiten Fleisch.",
    price: "2 Silber",
    rarity: "Häufig"
  },
  {
    name: "Schaf",
    strength: 0,
    agility: 0,
    skills: "",
    movement: 0,
    attack: "",
    damage: "",
    rideable: true,
    description:
      "Ergibt beim Scheren 2 Einheiten Wolle und beim Schlachten 5 Einheiten Fleisch.",
    price: "3 Silber",
    rarity: "Häufig"
  },
  {
    name: "Kuh",
    strength: 0,
    agility: 0,
    skills: "",
    movement: 0,
    attack: "",
    damage: "",
    rideable: true,
    description:
      "Ergibt beim Melken 1 Einheit Fleisch (als Milch) und beim Schlachten 6 Einheiten Fleisch.",
    price: "1 Gold",
    rarity: "Unüblich"
  },
  {
    name: "Huhn",
    strength: 0,
    agility: 0,
    skills: "",
    movement: 0,
    attack: "",
    damage: "",
    rideable: true,
    description: "Ergibt beim Schlachten 1 Einheit Fleisch.",
    price: "4 Kupfer",
    rarity: "Häufig"
  },
  {
    name: "Brieftaube, im Käfig",
    strength: 0,
    agility: 0,
    skills: "",
    movement: 0,
    attack: "",
    damage: "",
    rideable: true,
    description:
      "Fliegt zum heimischen Taubenschlag, wenn sie freigelassen wird.",
    price: "2 Silber",
    rarity: "Unüblich"
  }
];

export const findAnimal = (animals: Animal[], name: string) =>
  animals.find(animal => animal.name === name);

/** Tiere, die als Reittier gewählt werden dürfen. */
export const rideableAnimals = (animals: Animal[]) =>
  animals.filter(animal => animal.rideable);

export interface AnimalSkill {
  name: string;
  value: number;
}

/** Tier-Fertigkeiten ("Bewegen 2, Nahkampf 3") in Zeilen zerlegen. */
export const parseAnimalSkills = (skills: string): AnimalSkill[] =>
  skills
    .split(",")
    .map(part => part.trim())
    .filter(part => part.length > 0)
    .map(part => {
      const match = /^(.+?)\s+(\d+)$/.exec(part);
      return match
        ? { name: match[1] ?? part, value: Number(match[2]) }
        : { name: part, value: 0 };
    });

/** Zeilen wieder als String ("Bewegen 2, Nahkampf 3"). */
export const formatAnimalSkills = (rows: AnimalSkill[]): string =>
  rows.map(row => `${row.name} ${row.value}`).join(", ");
