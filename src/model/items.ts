import type { GearWeight } from "./weapons";

/** Verbreitung aus der Handelswarenliste (Spalte „Verbreitung"). */
export type Rarity = "Häufig" | "Unüblich" | "Selten";

export interface GearItem {
  name: string;
  weight: GearWeight;
  quantity: number;
  price: string; // Rohangabe aus der Quelle ("12 Kupfer"), ohne Anzeige
  rarity?: Rarity;
  description: string;
}

export const blankItem = (): GearItem => ({
  name: "Neuer Gegenstand",
  weight: "Normal",
  quantity: 1,
  price: "",
  description: ""
});

const item = (
  name: string,
  weight: GearWeight,
  price: string,
  rarity: Rarity
): GearItem => ({
  name,
  weight,
  quantity: 1,
  price,
  rarity,
  description: ""
});

export const ITEMS: GearItem[] = [
  // 1. Ausrüstung und Reisebedarf
  item("Pfeile, Eisenspitze", "Normal", "12 Kupfer", "Häufig"),
  item("Pfeile, Holzspitze", "Normal", "6 Kupfer", "Häufig"),
  item("Köcher", "–", "8 Kupfer", "Häufig"),
  item("Wurfhaken", "Normal", "3 Silber", "Unüblich"),
  item("Seil, 10 Meter", "Normal", "2 Silber", "Häufig"),
  item("Talgkerze", "Winzig", "6 Kupfer", "Häufig"),
  item("Öllampe", "Leicht", "5 Kupfer", "Häufig"),
  item("Laterne", "Leicht", "2 Silber", "Häufig"),
  item("Fackeln", "Normal", "5 Kupfer", "Häufig"),
  item("Seesack", "–", "8 Kupfer", "Häufig"),
  item("Rucksack", "–", "4 Silber", "Häufig"),
  item("Wasserschlauch", "–", "3 Silber", "Häufig"),
  item("Verbandszeug", "Leicht", "6 Kupfer", "Häufig"),
  item("Lampenöl", "Leicht", "2 Kupfer", "Häufig"),
  item("Tinte/Feder", "Winzig", "2 Silber", "Unüblich"),
  item("Pergament", "Winzig", "6 Kupfer", "Unüblich"),
  item("Decke", "Leicht", "7 Kupfer", "Häufig"),
  item("Felldecke", "Normal", "3 Silber", "Häufig"),
  item("Feuerstein/Stahl", "Winzig", "2 Kupfer", "Häufig"),
  item("Dietriche", "Winzig", "1 Gold", "Unüblich"),
  item("Eiserne Rationen", "Normal", "1 Silber", "Häufig"),

  // 2. Kochen, Haushalt und Handwerk
  item("Feldküche", "Schwer", "4 Silber", "Unüblich"),
  item("Kessel", "Normal", "18 Kupfer", "Häufig"),
  item("Kelch, Metall", "Leicht", "7 Kupfer", "Unüblich"),
  item("Humpen", "Leicht", "2 Kupfer", "Häufig"),
  item("Teller, Metall", "Leicht", "8 Kupfer", "Unüblich"),
  item("Essmesser", "Winzig", "6 Kupfer", "Häufig"),
  item("Löffel", "Winzig", "8 Kupfer", "Unüblich"),
  item("Tellereisen", "Normal", "5 Silber", "Häufig"),
  item("Kleintierfallen", "Leicht", "1 Silber", "Häufig"),
  item("Fass", "Schwer", "8 Kupfer", "Häufig"),
  item("Tonkrug", "Leicht", "5 Kupfer", "Häufig"),

  // 3. Zelte, Jagd und Fischerei
  item("Zelt, klein", "Normal", "2 Silber", "Häufig"),
  item("Zelt, groß", "Schwer", "5 Silber", "Unüblich"),
  item("Angelhaken/Schnur", "Leicht", "4 Kupfer", "Häufig"),
  item("Fischernetz", "Normal", "1 Silber", "Häufig"),

  // 4. Werkzeuge, Wissen und Magie
  item("Lupe", "Winzig", "3 Gold", "Selten"),
  item("Heiliges Symbol", "Winzig", "1 Silber", "Unüblich"),
  item("Kreide", "Winzig", "2 Kupfer", "Häufig"),
  item("Landkarte", "Winzig", "4 Silber", "Unüblich"),
  item("Fernrohr", "Normal", "3 Gold", "Selten"),
  item("Kristallkugel", "Leicht", "6 Silber", "Unüblich"),
  item("Stundenglas", "Leicht", "12 Silber", "Selten"),
  item("Waage", "Normal", "3 Silber", "Unüblich"),

  // 5. Musikinstrumente
  item("Flöte", "Leicht", "15 Kupfer", "Häufig"),
  item("Horn", "Normal", "3 Silber", "Häufig"),
  item("Leier", "Normal", "5 Silber", "Unüblich"),
  item("Harfe", "Schwer", "8 Silber", "Selten"),
  item("Trommel", "Normal", "18 Kupfer", "Häufig"),

  // 6. Gifte
  item("Tödliches Gift", "Winzig", "5 Silber", "Selten"),
  item("Lähmendes Gift", "Winzig", "4 Silber", "Selten"),
  item("Schlafgift", "Winzig", "3 Silber", "Selten"),
  item("Traumgift", "Winzig", "4 Silber", "Selten")
];
