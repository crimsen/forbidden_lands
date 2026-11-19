import type { GearWeight } from "./weapons";

export interface GearItem {
  name: string;
  weight: GearWeight;
  quantity: number;
  price: string; // Rohangabe aus der Quelle ("12 Kupfer"), ohne Anzeige
  description: string;
}

export const blankItem = (): GearItem => ({
  name: "Neuer Gegenstand",
  weight: "Normal",
  quantity: 1,
  price: "",
  description: ""
});

const item = (name: string, weight: GearWeight, price: string): GearItem => ({
  name,
  weight,
  quantity: 1,
  price,
  description: ""
});

export const ITEMS: GearItem[] = [
  // 1. Ausrüstung und Reisebedarf
  item("Pfeile, Eisenspitze", "Normal", "12 Kupfer"),
  item("Pfeile, Holzspitze", "Normal", "6 Kupfer"),
  item("Köcher", "–", "8 Kupfer"),
  item("Wurfhaken", "Normal", "3 Silber"),
  item("Seil, 10 Meter", "Normal", "2 Silber"),
  item("Talgkerze", "Winzig", "6 Kupfer"),
  item("Öllampe", "Leicht", "5 Kupfer"),
  item("Laterne", "Leicht", "2 Silber"),
  item("Fackeln", "Normal", "5 Kupfer"),
  item("Seesack", "–", "8 Kupfer"),
  item("Rucksack", "–", "4 Silber"),
  item("Wasserschlauch", "–", "3 Silber"),
  item("Verbandszeug", "Leicht", "6 Kupfer"),
  item("Lampenöl", "Leicht", "2 Kupfer"),
  item("Tinte/Feder", "Winzig", "2 Silber"),
  item("Pergament", "Winzig", "6 Kupfer"),
  item("Decke", "Leicht", "7 Kupfer"),
  item("Felldecke", "Normal", "3 Silber"),
  item("Feuerstein/Stahl", "Winzig", "2 Kupfer"),
  item("Dietriche", "Winzig", "1 Gold"),
  item("Eiserne Rationen", "Normal", "1 Silber"),

  // 2. Kochen, Haushalt und Handwerk
  item("Feldküche", "Schwer", "4 Silber"),
  item("Kessel", "Normal", "18 Kupfer"),
  item("Kelch, Metall", "Leicht", "7 Kupfer"),
  item("Humpen", "Leicht", "2 Kupfer"),
  item("Teller, Metall", "Leicht", "8 Kupfer"),
  item("Essmesser", "Winzig", "6 Kupfer"),
  item("Löffel", "Winzig", "8 Kupfer"),
  item("Tellereisen", "Normal", "5 Silber"),
  item("Kleintierfallen", "Leicht", "1 Silber"),
  item("Fass", "Schwer", "8 Kupfer"),
  item("Tonkrug", "Leicht", "5 Kupfer"),

  // 3. Zelte, Jagd und Fischerei
  item("Zelt, klein", "Normal", "2 Silber"),
  item("Zelt, groß", "Schwer", "5 Silber"),
  item("Angelhaken/Schnur", "Leicht", "4 Kupfer"),
  item("Fischernetz", "Normal", "1 Silber"),

  // 4. Werkzeuge, Wissen und Magie
  item("Lupe", "Winzig", "3 Gold"),
  item("Heiliges Symbol", "Winzig", "1 Silber"),
  item("Kreide", "Winzig", "2 Kupfer"),
  item("Landkarte", "Winzig", "4 Silber"),
  item("Fernrohr", "Normal", "3 Gold"),
  item("Kristallkugel", "Leicht", "6 Silber"),
  item("Stundenglas", "Leicht", "12 Silber"),
  item("Waage", "Normal", "3 Silber"),

  // 5. Musikinstrumente
  item("Flöte", "Leicht", "15 Kupfer"),
  item("Horn", "Normal", "3 Silber"),
  item("Leier", "Normal", "5 Silber"),
  item("Harfe", "Schwer", "8 Silber"),
  item("Trommel", "Normal", "18 Kupfer"),

  // 6. Gifte
  item("Tödliches Gift", "Winzig", "5 Silber"),
  item("Lähmendes Gift", "Winzig", "4 Silber"),
  item("Schlafgift", "Winzig", "3 Silber"),
  item("Traumgift", "Winzig", "4 Silber")
];
