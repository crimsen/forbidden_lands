import { gearWeight, type GearWeight } from "./weapons";

export type ArmorPart = "Kopf" | "Körper" | "Schild";

export interface ArmorItem {
  name: string;
  part: ArmorPart;
  rating: number; // Rüstungsschutz bzw. Schildbonus
  weight: GearWeight;
  properties: string;
  price: number | null; // Silber, wird nicht angezeigt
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
  price: number | null
): ArmorItem => ({
  name,
  part,
  rating,
  properties,
  weight: gearWeight(properties),
  price,
  notes: ""
});

export const ARMOR_ITEMS: ArmorItem[] = [
  // Körper
  armor("Lederrüstung", "Körper", 2, "Leicht", 4),
  armor("Verstärkte Lederrüstung", "Körper", 3, "–", 6),
  armor(
    "Kettenrüstung",
    "Körper",
    6,
    "Schwerer Gegenstand. Rüstungsschutz 3 gegen Pfeile und Stiche",
    24
  ),
  armor(
    "Plattenrüstung",
    "Körper",
    8,
    "Schwerer Gegenstand. Modifiziert Bewegen um -2",
    80
  ),

  // Kopf
  armor("Verstärkte Lederkappe", "Kopf", 1, "Leicht", 3),
  armor("Helm, offen", "Kopf", 2, "Leicht", 8),
  armor("Helm, geschlossen", "Kopf", 3, "–", 18),
  armor("Topfhelm", "Kopf", 4, "Modifiziert Auskundschaften um -2", 30),

  // Schilde
  armor("Schild, klein", "Schild", 1, "Leicht", 6),
  armor("Schild, groß", "Schild", 2, "–", 15)
];
