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
  rarity: Rarity | undefined,
  description = ""
): GearItem => {
  const entry: GearItem = { name, weight, quantity: 1, price, description };
  if (rarity) entry.rarity = rarity;
  return entry;
};

export const ITEMS: GearItem[] = [
  // 1. Handelswaren – Ausrüstung und Reisebedarf
  item(
    "Pfeile, Eisenspitze",
    "Normal",
    "12 Kupfer",
    "Häufig",
    "Erhöht den Pfeile-Ressourcenwürfel um eine Stufe."
  ),
  item(
    "Pfeile, Holzspitze",
    "Normal",
    "6 Kupfer",
    "Häufig",
    "Erhöht den Pfeile-Ressourcenwürfel um eine Stufe. Rüstungsschutz zählt doppelt."
  ),
  item("Köcher", "–", "8 Kupfer", "Häufig", "Erhöht nicht die Traglast."),
  item(
    "Wurfhaken",
    "Normal",
    "3 Silber",
    "Unüblich",
    "Ausrüstungsbonus +1 beim Klettern."
  ),
  item(
    "Seil, 10 Meter",
    "Normal",
    "2 Silber",
    "Häufig",
    "Ausrüstungsbonus +1 beim Klettern."
  ),
  item(
    "Talgkerze",
    "Winzig",
    "6 Kupfer",
    "Häufig",
    "Beleuchtet einen Tagesabschnitt lang auf Armeslänge."
  ),
  item(
    "Öllampe",
    "Leicht",
    "5 Kupfer",
    "Häufig",
    "Beleuchtet in naher Reichweite. Nur in geschlossenen Räumen verwendbar. Erfordert Lampenöl."
  ),
  item(
    "Laterne",
    "Leicht",
    "2 Silber",
    "Häufig",
    "Beleuchtet in naher Reichweite. Erfordert Lampenöl."
  ),
  item(
    "Fackeln",
    "Normal",
    "5 Kupfer",
    "Häufig",
    "Erhöht den Fackeln-Ressourcenwürfel um eine Stufe. Beleuchtet in naher Reichweite. Würfle den Ressourcenwürfel jeden Zug (alle 15 Minuten)."
  ),
  item("Seesack", "–", "8 Kupfer", "Häufig", "Erhöht nicht die Traglast."),
  item("Rucksack", "–", "4 Silber", "Häufig", "Erhöht nicht die Traglast."),
  item(
    "Wasserschlauch",
    "–",
    "3 Silber",
    "Häufig",
    "Erforderlich, um Wasser zu transportieren. Erhöht nicht die Traglast."
  ),
  item(
    "Verbandszeug",
    "Leicht",
    "6 Kupfer",
    "Häufig",
    "Ausrüstungsbonus +1 auf Heilen."
  ),
  item(
    "Lampenöl",
    "Leicht",
    "2 Kupfer",
    "Häufig",
    "Hält einen Tagesabschnitt."
  ),
  item(
    "Tinte/Feder",
    "Winzig",
    "2 Silber",
    "Unüblich",
    "Kann benutzt werden, um Zauber niederzuschreiben."
  ),
  item(
    "Pergament",
    "Winzig",
    "6 Kupfer",
    "Unüblich",
    "Kann benutzt werden, um Zauber niederzuschreiben."
  ),
  item(
    "Decke",
    "Leicht",
    "7 Kupfer",
    "Häufig",
    "Ausrüstungsbonus +1 gegen Unterkühlung."
  ),
  item(
    "Felldecke",
    "Normal",
    "3 Silber",
    "Häufig",
    "Ausrüstungsbonus +2 gegen Unterkühlung."
  ),
  item(
    "Feuerstein/Stahl",
    "Winzig",
    "2 Kupfer",
    "Häufig",
    "Ausrüstungsbonus +1 beim Lager Aufschlagen auf Reisen."
  ),
  item(
    "Dietriche",
    "Winzig",
    "1 Gold",
    "Unüblich",
    "Ausrüstungsbonus +1 auf Fingerfertigkeit beim Schlösserknacken."
  ),
  item(
    "Eiserne Rationen",
    "Normal",
    "1 Silber",
    "Häufig",
    "Eine Einheit Nahrung. Erhöht den Nahrung-Ressourcenwürfel um eine Stufe."
  ),

  // 2. Handelswaren – Kochen, Haushalt und Handwerk
  item(
    "Feldküche",
    "Schwer",
    "4 Silber",
    "Unüblich",
    "Ein Koch kann 2W6 Einheiten Nahrung pro Tagesabschnitt kochen."
  ),
  item(
    "Kessel",
    "Normal",
    "18 Kupfer",
    "Häufig",
    "Ein Koch kann W6+2 Einheiten Nahrung/Tagesabschnitt kochen."
  ),
  item("Kelch, Metall", "Leicht", "7 Kupfer", "Unüblich"),
  item("Humpen", "Leicht", "2 Kupfer", "Häufig"),
  item("Teller, Metall", "Leicht", "12 Kupfer", "Unüblich"),
  item("Essmesser", "Winzig", "8 Kupfer", "Häufig"),
  item("Löffel", "Winzig", "8 Kupfer", "Häufig"),
  item(
    "Tellereisen",
    "Normal",
    "5 Silber",
    "Häufig",
    "Ausrüstungsbonus +2 beim Jagen auf Reisen."
  ),
  item(
    "Kleintierfallen",
    "Leicht",
    "1 Silber",
    "Häufig",
    "Ausrüstungsbonus +1 beim Jagen auf Reisen."
  ),
  item(
    "Fass",
    "Schwer",
    "8 Kupfer",
    "Häufig",
    "Fasst 10 Einheiten Wasser oder andere Flüssigkeit."
  ),
  item(
    "Tonkrug",
    "Leicht",
    "5 Kupfer",
    "Häufig",
    "Fasst 1 Einheit Wasser oder andere Flüssigkeit."
  ),

  // 3. Handelswaren – Zelte, Jagd und Fischerei
  item(
    "Zelt, klein",
    "Normal",
    "2 Silber",
    "Häufig",
    "Für zwei Personen. Ausrüstungsbonus +2 beim Lager Aufschlagen auf Reisen."
  ),
  item(
    "Zelt, groß",
    "Schwer",
    "5 Silber",
    "Unüblich",
    "Für sechs Personen. Ausrüstungsbonus +2 beim Lager Aufschlagen auf Reisen."
  ),
  item(
    "Angelhaken/Schnur",
    "Leicht",
    "4 Kupfer",
    "Häufig",
    "Ausrüstungsbonus +1 beim Fischen auf Reisen."
  ),
  item(
    "Fischernetz",
    "Normal",
    "1 Silber",
    "Häufig",
    "Ausrüstungsbonus +1 beim Fischen auf Reisen."
  ),

  // 4. Handelswaren – Werkzeuge, Wissen und Magie
  item(
    "Lupe",
    "Winzig",
    "3 Gold",
    "Selten",
    "Kann als Zauberkomponente genutzt werden."
  ),
  item(
    "Heiliges Symbol",
    "Winzig",
    "1 Silber",
    "Unüblich",
    "Kann als Zauberkomponente genutzt werden."
  ),
  item(
    "Kreide",
    "Winzig",
    "2 Kupfer",
    "Häufig",
    "Kann von Symbolisten genutzt werden."
  ),
  item(
    "Landkarte",
    "Winzig",
    "4 Silber",
    "Unüblich",
    "Kann als Zauberkomponente genutzt werden."
  ),
  item(
    "Fernrohr",
    "Normal",
    "3 Gold",
    "Selten",
    "Ausrüstungsbonus +2 auf Auskundschaften in weiter Reichweite."
  ),
  item(
    "Kristallkugel",
    "Leicht",
    "6 Silber",
    "Unüblich",
    "Kann als Zauberkomponente genutzt werden."
  ),
  item(
    "Stundenglas",
    "Leicht",
    "12 Silber",
    "Selten",
    "Kann als Zauberkomponente genutzt werden."
  ),
  item(
    "Waage",
    "Normal",
    "8 Silber",
    "Unüblich",
    "Kann als Zauberkomponente genutzt werden."
  ),

  // 5. Handelswaren – Musikinstrumente
  item(
    "Flöte",
    "Leicht",
    "15 Kupfer",
    "Häufig",
    "Ausrüstungsbonus +1 auf Darbietung."
  ),
  item(
    "Horn",
    "Normal",
    "3 Silber",
    "Häufig",
    "Ausrüstungsbonus +1 auf Darbietung."
  ),
  item(
    "Leier",
    "Normal",
    "5 Silber",
    "Unüblich",
    "Ausrüstungsbonus +1 auf Darbietung."
  ),
  item(
    "Harfe",
    "Schwer",
    "8 Silber",
    "Selten",
    "Ausrüstungsbonus +2 auf Darbietung."
  ),
  item(
    "Trommel",
    "Normal",
    "18 Kupfer",
    "Häufig",
    "Ausrüstungsbonus +1 auf Darbietung."
  ),

  // 6. Handelswaren – Gifte
  item(
    "Tödliches Gift",
    "Winzig",
    "5 Silber",
    "Selten",
    "Wirksamkeit 3. Jede Steigerung der Wirksamkeit verdoppelt den Preis."
  ),
  item(
    "Lähmendes Gift",
    "Winzig",
    "4 Silber",
    "Selten",
    "Wirksamkeit 3. Jede Steigerung der Wirksamkeit verdoppelt den Preis."
  ),
  item(
    "Schlafgift",
    "Winzig",
    "3 Silber",
    "Selten",
    "Wirksamkeit 3. Jede Steigerung der Wirksamkeit verdoppelt den Preis."
  ),
  item(
    "Traumgift",
    "Winzig",
    "4 Silber",
    "Selten",
    "Wirksamkeit 3. Jede Steigerung der Wirksamkeit verdoppelt den Preis."
  ),

  // 7. Kleidungsstücke
  item("Lumpen", "–", "5 Kupfer", "Häufig", "Malus –2 auf Manipulation."),
  item("Einfache Kleidung", "–", "15 Kupfer", "Häufig"),
  item(
    "Edle Kleidung",
    "–",
    "4 Gold",
    "Selten",
    "Ausrüstungsbonus +2 auf Manipulation."
  ),
  item(
    "Pelzmantel",
    "–",
    "3 Silber",
    "Unüblich",
    "Ausrüstungsbonus +2 gegen Unterkühlung."
  ),
  item("Tunika", "–", "1 Silber", "Häufig"),
  item("Umhang", "–", "2 Silber", "Unüblich"),
  item(
    "Stiefel",
    "–",
    "3 Silber",
    "Unüblich",
    "Ausrüstungsbonus +2 beim Marschieren."
  ),
  item(
    "Gürtelschnalle, Silber",
    "–",
    "8 Silber",
    "Unüblich",
    "Ausrüstungsbonus +1 auf Manipulation."
  ),

  // 8. Fahrzeuge
  item(
    "Karren",
    "–",
    "15 Silber",
    "Häufig",
    "Benötigt ein Zugtier. Kann bis zu zwei Personen und 50 Gegenstände befördern."
  ),
  item(
    "Wagen",
    "–",
    "3 Gold",
    "Häufig",
    "Benötigt zwei Zugtiere. Kann bis zu vier Personen und 200 Gegenstände befördern."
  ),
  item(
    "Kanu",
    "–",
    "6 Silber",
    "Häufig",
    "Kann bis zu zwei Personen und 10 Gegenstände befördern."
  ),
  item(
    "Ruderboot",
    "–",
    "15 Silber",
    "Häufig",
    "Kann bis zu vier Personen und 50 Gegenstände befördern."
  ),
  item(
    "Segelboot",
    "–",
    "4 Gold",
    "Unüblich",
    "Kann bis zu sechs Personen und 200 Gegenstände befördern."
  ),

  // 9. Rohstoffe
  item("Eisenerz", "–", "4 Kupfer", undefined),
  item("Eisen", "–", "1 Silber", undefined),
  item("Silber", "–", "1 Gold", undefined),
  item("Gold", "–", "10 Gold", undefined),
  item("Stein", "–", "2 Kupfer", undefined),
  item("Glas", "–", "8 Silber", undefined),
  item("Holz", "–", "3 Kupfer", undefined),
  item("Leder", "–", "12 Kupfer", undefined),
  item("Tuch, Wolle", "–", "8 Kupfer", undefined),
  item("Tuch, Seide", "–", "1 Gold", undefined),
  item("Wolle", "–", "4 Kupfer", undefined),
  item("Korn", "–", "3 Kupfer", undefined),
  item("Fleisch", "–", "6 Kupfer", undefined),
  item("Fell", "–", "8 Kupfer", undefined),
  item("Mehl", "–", "6 Kupfer", undefined),
  item("Gemüse", "–", "4 Kupfer", undefined),
  item("Fisch", "–", "5 Kupfer", undefined),
  item("Brot", "–", "1 Silber", undefined),
  item("Talg", "–", "6 Kupfer", undefined),
  item("Kräuter", "–", "2 Silber", undefined),

  // 10. Werkzeuge
  item("Säge", "Normal", "5 Silber", "Unüblich"),
  item("Hammer", "Normal", "1 Silber", "Häufig"),
  item("Vorschlaghammer", "Schwer", "2 Silber", "Häufig"),
  item("Spitzhacke", "Normal", "15 Kupfer", "Häufig"),
  item("Schaufel", "Normal", "2 Silber", "Häufig"),
  item("Holzfälleraxt", "Normal", "2 Silber", "Häufig"),
  item("Kneifzange", "Leicht", "2 Silber", "Unüblich"),
  item("Nadel und Faden", "Winzig", "3 Kupfer", "Häufig")
];
