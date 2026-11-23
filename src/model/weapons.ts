export type GearWeight = "Normal" | "Leicht" | "Schwer" | "Winzig" | "–";

export interface Weapon {
  name: string;
  grip: string; // "1H" | "2H" | "–"
  bonus: string; // "+1", "+2", "–"
  damage: number;
  range: string; // "Arm" | "Nah" | "Kurz" | "Weit"
  properties: string; // Freitext, z. B. "Leicht, Stich"
  weight: GearWeight;
  price: number | null; // Silber, wird nicht angezeigt
  notes: string;
}

/** Gewicht aus den Eigenschaften ableiten. */
export const gearWeight = (properties: string): GearWeight => {
  if (properties.includes("Schwer")) return "Schwer";
  if (properties.includes("Leicht")) return "Leicht";
  if (properties.includes("Winzig")) return "Winzig";
  return "Normal";
};

/** Gewicht einer Waffe; Unbewaffnet ist der Sonderfall. */
export const weaponWeight = (name: string, properties: string): GearWeight =>
  name === "Unbewaffnet" ? "–" : gearWeight(properties);

/** Bonuswürfel einer Waffe: "+2" → 2, "–" → 0. */
export const weaponBonusDice = (bonus: string): number => {
  const value = Number.parseInt(bonus, 10);
  return Number.isNaN(value) ? 0 : value;
};

export const blankWeapon = (): Weapon => ({
  name: "Neue Waffe",
  grip: "1H",
  bonus: "–",
  damage: 1,
  range: "Arm",
  properties: "",
  weight: "Normal",
  price: null,
  notes: ""
});

const weapon = (
  name: string,
  grip: string,
  bonus: string,
  damage: number,
  range: string,
  properties: string,
  price: number | null
): Weapon => ({
  name,
  grip,
  bonus,
  damage,
  range,
  properties,
  weight: weaponWeight(name, properties),
  price,
  notes: ""
});

export const WEAPONS: Weapon[] = [
  // Nahkampfwaffen
  weapon("Unbewaffnet", "–", "–", 1, "Arm", "Stumpf", null),
  weapon("Messer", "1H", "+1", 1, "Arm", "Leicht, Stich", 1),
  weapon("Dolch", "1H", "+1", 1, "Arm", "Leicht, Scharf, Stich", 2),
  weapon("Falchion", "1H", "+1", 2, "Arm", "Scharf, Stich", 4),
  weapon("Kurzschwert", "1H", "+2", 1, "Arm", "Scharf, Stich, Parade", 6),
  weapon("Breitschwert", "1H", "+2", 2, "Arm", "Scharf, Stich, Parade", 10),
  weapon(
    "Langschwert",
    "1H",
    "+2",
    2,
    "Arm",
    "Schwer, Scharf, Stich, Parade",
    18
  ),
  weapon(
    "Bidenhänder",
    "2H",
    "+2",
    3,
    "Arm",
    "Schwer, Scharf, Stich, Parade",
    40
  ),
  weapon("Krummsäbel", "1H", "+1", 2, "Arm", "Scharf, Stich, Haken, Parade", 8),
  weapon("Handaxt", "1H", "+2", 2, "Arm", "Scharf, Haken", 2),
  weapon("Streitaxt", "1H", "+2", 2, "Arm", "Schwer, Scharf, Haken", 6),
  weapon("Zweihandaxt", "2H", "+2", 3, "Arm", "Schwer, Scharf, Haken", 18),
  weapon("Streitkolben", "1H", "+2", 1, "Arm", "Stumpf", 4),
  weapon("Morgenstern", "1H", "+2", 2, "Arm", "Stumpf", 8),
  weapon("Kriegshammer", "1H", "+2", 2, "Arm", "Stumpf, Haken", 12),
  weapon("Kriegsflegel", "1H", "+1", 2, "Nah", "Stumpf", 16),
  weapon("Holzkeule", "1H", "+1", 1, "Arm", "Stumpf", 1),
  weapon("Große Holzkeule", "2H", "+1", 2, "Arm", "Schwer, Stumpf", 2),
  weapon(
    "Schwerer Kriegshammer",
    "2H",
    "+2",
    3,
    "Arm",
    "Schwer, Stumpf, Haken",
    22
  ),
  weapon("Kampfstab", "2H", "+1", 1, "Nah", "Stumpf, Haken, Parade", 1),
  weapon("Speer", "1H", "+1", 1, "Nah", "Stich", 2),
  weapon("Langspeer", "2H", "+2", 1, "Nah", "Stich", 4),
  weapon("Pike", "2H", "+2", 2, "Nah", "Schwer, Stich", 12),
  weapon(
    "Hellebarde",
    "2H",
    "+2",
    2,
    "Nah",
    "Schwer, Stich, Scharf, Haken",
    30
  ),
  weapon("Dreizack", "2H", "+1", 2, "Nah", "Stich, Haken", 6),

  // Fernkampfwaffen
  weapon("Stein", "1H", "–", 1, "Nah", "Leicht", null),
  weapon("Wurfmesser", "1H", "+1", 1, "Nah", "Leicht", 1),
  weapon("Wurfaxt", "1H", "+1", 2, "Nah", "", 2),
  weapon("Wurfspeer", "1H", "+2", 1, "Kurz", "", 2),
  weapon("Schleuder", "1H", "+1", 1, "Kurz", "Leicht", 1),
  weapon("Kurzbogen", "2H", "+2", 1, "Kurz", "Leicht", 6),
  weapon("Langbogen", "2H", "+2", 1, "Weit", "", 12),
  weapon(
    "Leichte Armbrust",
    "2H",
    "+1",
    2,
    "Weit",
    "Laden ist eine langsame Aktion",
    24
  ),
  weapon(
    "Schwere Armbrust",
    "2H",
    "+1",
    3,
    "Weit",
    "Schwer; Laden ist eine langsame Aktion",
    40
  )
];

/** Getragene Waffen zu Beginn: jeder hat Unbewaffnet. */
export const initialWeapons = (weapons: Weapon[]): Weapon[] =>
  weapons
    .filter(weapon => weapon.name === "Unbewaffnet")
    .map(weapon => ({ ...weapon }));
