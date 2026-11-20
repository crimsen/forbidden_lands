import { loadOf } from "./load";
import type { Attribute } from "./index";
import type { Animal } from "./animals";
import type { ArmorItem } from "./armor";
import type { Consumable } from "./consumables";
import type { GearItem } from "./items";
import type { GearWeight, Weapon } from "./weapons";

/** Eine Zeile im Inventar: beliebige Ausrüstung, mit "ausgerüstet"-Status. */
export interface GearEntry<T> {
  id: string;
  equipped: boolean;
  data: T;
}

export type GearKind = "weapon" | "armor" | "consumable" | "item";

/** Alle Ausrüstung eines Besitzers (Charakter oder Reittier). */
export interface GearSet {
  weapons: GearEntry<Weapon>[];
  armor: GearEntry<ArmorItem>[];
  consumables: GearEntry<Consumable>[];
  items: GearEntry<GearItem>[];
}

export type GearListKey = keyof GearSet;

export interface MountState {
  id: string;
  name: string;
  animalName: string;
  /** Stärke wie ein Charakter-Attribut: Wert plus erlittener Schaden. */
  strength: Attribute;
  agility: Attribute;
  movement: number;
  skills: string;
  attack: string;
  damage: string;
  dead: boolean;
  gear: GearSet;
}

/** Auswahl eines Trägers (Charakter oder Reittier) für Formulare/Tabellen. */
export interface CarrierOption {
  label: string;
  value: string;
}

export const createEntry = <T>(data: T, equipped = true): GearEntry<T> => ({
  id: crypto.randomUUID(),
  equipped,
  data
});

export const emptyGearSet = (): GearSet => ({
  weapons: [],
  armor: [],
  consumables: [],
  items: []
});

/** Überträgt die Spielwerte einer Tierart auf ein Reittier (frischer Schaden). */
export const applyAnimalStats = (mount: MountState, animal: Animal) => {
  mount.animalName = animal.name;
  mount.strength = { value: animal.strength, health: animal.strength };
  mount.agility = { value: animal.agility, health: animal.agility };
  mount.movement = animal.movement;
  mount.skills = animal.skills;
  mount.attack = animal.attack;
  mount.damage = animal.damage;
};

/** Neues Reittier einer Tierart. */
export const mountFromAnimal = (animal: Animal): MountState => {
  const mount: MountState = {
    id: crypto.randomUUID(),
    name: "",
    animalName: animal.name,
    strength: { value: 0, health: 0 },
    agility: { value: 0, health: 0 },
    movement: 0,
    skills: "",
    attack: "",
    damage: "",
    dead: false,
    gear: emptyGearSet()
  };
  applyAnimalStats(mount, animal);
  return mount;
};

export interface GearRow {
  id: string;
  kind: GearKind;
  equipped: boolean;
  name: string;
  weight: GearWeight;
  load: number;
  quantity: number;
  description: string;
  data: Weapon | ArmorItem | Consumable | GearItem;
}

/** Flache Zeilen (für Tabellen) aus einem Ausrüstungssatz. */
export const listGear = (set: GearSet): GearRow[] => {
  const rows: GearRow[] = [];

  for (const entry of set.weapons) {
    rows.push({
      id: entry.id,
      kind: "weapon",
      equipped: entry.equipped,
      name: entry.data.name,
      weight: entry.data.weight,
      load: loadOf(entry.data.weight),
      quantity: 1,
      description: entry.data.notes,
      data: entry.data
    });
  }

  for (const entry of set.armor) {
    rows.push({
      id: entry.id,
      kind: "armor",
      equipped: entry.equipped,
      name: entry.data.name,
      weight: entry.data.weight,
      load: loadOf(entry.data.weight),
      quantity: 1,
      description: entry.data.notes,
      data: entry.data
    });
  }

  for (const entry of set.consumables) {
    rows.push({
      id: entry.id,
      kind: "consumable",
      equipped: entry.equipped,
      name: entry.data.name,
      weight: "–",
      load: entry.data.die !== null ? 1 : 0,
      quantity: 1,
      description:
        entry.data.die !== null ? `Würfel ${entry.data.die}` : "aufgebraucht",
      data: entry.data
    });
  }

  for (const entry of set.items) {
    rows.push({
      id: entry.id,
      kind: "item",
      equipped: entry.equipped,
      name: entry.data.name,
      weight: entry.data.weight,
      load: loadOf(entry.data.weight, entry.data.quantity),
      quantity: entry.data.quantity,
      description: entry.data.description,
      data: entry.data
    });
  }

  return rows;
};

export const gearSetLoad = (set: GearSet): number =>
  listGear(set).reduce((sum, row) => sum + row.load, 0);

export const locateEntry = (
  set: GearSet,
  id: string
): { key: GearListKey; index: number } | null => {
  const keys: GearListKey[] = ["weapons", "armor", "consumables", "items"];
  for (const key of keys) {
    const index = (set[key] as GearEntry<unknown>[]).findIndex(
      entry => entry.id === id
    );
    if (index >= 0) return { key, index };
  }
  return null;
};
