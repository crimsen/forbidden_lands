export interface Animal {
  name: string;
  strength: number;
  agility: number;
  skills: string;
  movement: number;
  attack: string;
  damage: string;
}

export const ANIMALS: Animal[] = [
  {
    name: "Bär",
    strength: 6,
    agility: 2,
    skills: "Nahkampf 3, Auskundschaften 3",
    movement: 1,
    attack: "Pranke",
    damage: "2 Schnittwunde"
  },
  {
    name: "Wolf",
    strength: 4,
    agility: 4,
    skills: "Bewegen 3, Nahkampf 3, Auskundschaften 5",
    movement: 2,
    attack: "Biss",
    damage: "1 Schnittwunde"
  },
  {
    name: "Fuchs",
    strength: 2,
    agility: 4,
    skills: "Bewegen 2, Nahkampf 2, Auskundschaften 4",
    movement: 1,
    attack: "Biss",
    damage: "1 Schnittwunde"
  },
  {
    name: "Hirsch",
    strength: 3,
    agility: 4,
    skills: "Bewegen 4, Auskundschaften 4",
    movement: 2,
    attack: "Hörner",
    damage: "1 stumpfer Schlag"
  },
  {
    name: "Wildschwein",
    strength: 4,
    agility: 2,
    skills: "Nahkampf 3, Auskundschaften 3",
    movement: 1,
    attack: "Hauer",
    damage: "1 stumpfer Schlag"
  },
  {
    name: "Reitpferd",
    strength: 5,
    agility: 4,
    skills: "Bewegen 2, Auskundschaften 3",
    movement: 2,
    attack: "Tritt",
    damage: "1 stumpfer Schlag"
  },
  {
    name: "Schlachtross",
    strength: 6,
    agility: 5,
    skills: "Bewegen 3, Nahkampf 2, Auskundschaften 3",
    movement: 2,
    attack: "Tritt",
    damage: "1 stumpfer Schlag"
  },
  {
    name: "Esel",
    strength: 3,
    agility: 3,
    skills: "Bewegen 2, Ausdauer 2, Auskundschaften 3",
    movement: 2,
    attack: "Tritt",
    damage: "1 stumpfer Schlag"
  },
  {
    name: "Canidischer Kriegshund",
    strength: 5,
    agility: 3,
    skills: "Bewegen 2, Nahkampf 3, Auskundschaften 3",
    movement: 2,
    attack: "Biss",
    damage: "1 Schnittwunde"
  },
  {
    name: "Krokodil",
    strength: 4,
    agility: 2,
    skills: "Nahkampf 3, Auskundschaften 3",
    movement: 1,
    attack: "Biss",
    damage: "2 Schnittwunden"
  }
];

export const findAnimal = (animals: Animal[], name: string) =>
  animals.find(animal => animal.name === name);
