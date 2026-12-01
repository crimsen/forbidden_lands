import { gearWeight, type GearWeight } from "./weapons";
import type { Rarity } from "./items";
import { diceLabel } from "./roll";

export type ArmorPart = "Kopf" | "Körper" | "Schild";

export interface ArmorItem {
  name: string;
  part: ArmorPart;
  rating: number; // Rüstungsschutz bzw. Schildbonus
  weight: GearWeight;
  properties: string;
  price: number | null; // Silber, wird nicht angezeigt
  rarity?: Rarity;
  notes: string;
}

export const blankArmor = (part: ArmorPart): ArmorItem => ({
  name: part === "Schild" ? "Neues Schild" : "Neue Rüstung",
  part,
  rating: 1,
  weight: "Normal",
  properties: "",
  price: null,
  notes: ""
});

const armor = (
  name: string,
  part: ArmorPart,
  rating: number,
  properties: string,
  price: number | null,
  rarity: Rarity
): ArmorItem => ({
  name,
  part,
  rating,
  properties,
  weight: gearWeight(properties),
  price,
  rarity,
  notes: ""
});

export const ARMOR_ITEMS: ArmorItem[] = [
  // Körper
  armor("Lederrüstung", "Körper", 2, "Leicht", 4, "Häufig"),
  armor("Verstärkte Lederrüstung", "Körper", 3, "–", 6, "Unüblich"),
  armor(
    "Kettenrüstung",
    "Körper",
    6,
    "Schwerer Gegenstand. Rüstungsschutz 3 gegen Pfeile und Stiche",
    24,
    "Unüblich"
  ),
  armor(
    "Plattenrüstung",
    "Körper",
    8,
    "Schwerer Gegenstand. Modifiziert Bewegen um -2",
    80,
    "Selten"
  ),

  // Kopf
  armor("Verstärkte Lederkappe", "Kopf", 1, "Leicht", 3, "Unüblich"),
  armor("Helm, offen", "Kopf", 2, "Leicht", 8, "Unüblich"),
  armor("Helm, geschlossen", "Kopf", 3, "–", 18, "Unüblich"),
  armor(
    "Topfhelm",
    "Kopf",
    4,
    "Modifiziert Auskundschaften um -2",
    30,
    "Selten"
  ),

  // Schilde
  armor("Schild, klein", "Schild", 1, "Leicht", 6, "Häufig"),
  armor("Schild, groß", "Schild", 2, "–", 15, "Unüblich")
];

/** Würfelanzahl eines Rüstungswurfs: Summe der Rüstungswerte plus natürliche
 *  Rüstung (kein Körperteil, keine Abnutzung). */
export const armorDice = (armors: ArmorItem[], naturalArmor = 0): number =>
  armors.reduce((total, armor) => total + armor.rating, 0) +
  Math.max(0, naturalArmor);

/** Schaden auf Stärke nach dem Rüstungswurf; nie negativ. */
export const damageAfterArmor = (damage: number, absorbed: number): number =>
  Math.max(0, damage - absorbed);

/** Dice+-Notation des Rüstungswurfs: eine Gruppe je Teil, damit die 1en der
 *  jeweiligen Rüstung zugeordnet werden können, z. B.
 *  `2d6{R}#Lederrüstung + 2d6{R}#Helm offen`. Die natürliche Rüstung ist eine
 *  eigene, nicht abnutzende Gruppe. */
export const armorRollNotation = (
  armors: ArmorItem[],
  naturalArmor = 0
): string => {
  const parts = armors
    .filter(armor => armor.rating > 0)
    .map(armor => `${armor.rating}d6{R}#${diceLabel(armor.name)}`);
  if (naturalArmor > 0) parts.push(`${naturalArmor}d6{R}#Natürliche Rüstung`);
  return parts.join(" + ");
};

/** Rüstungswert nach Abnutzung; nie negativ. */
export const degradeArmorRating = (rating: number, amount: number): number =>
  Math.max(0, rating - amount);
