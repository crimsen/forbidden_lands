export type SpellDiscipline =
  | "Allgemein"
  | "Heilung"
  | "Gestaltwandlung"
  | "Drittes Auge"
  | "Zeichenmagie"
  | "Steingesang"
  | "Blutmagie"
  | "Todesmagie";

export interface Spell {
  name: string;
  discipline: SpellDiscipline;
  rank: number;
  effect: string;
}

export const SPELL_DISCIPLINES: SpellDiscipline[] = [
  "Allgemein",
  "Heilung",
  "Gestaltwandlung",
  "Drittes Auge",
  "Zeichenmagie",
  "Steingesang",
  "Blutmagie",
  "Todesmagie"
];

/** Disziplin → zugehöriges Magietalent. */
export const DISCIPLINE_TALENT: Record<
  Exclude<SpellDiscipline, "Allgemein">,
  string
> = {
  Heilung: "Weg der Heilung",
  Gestaltwandlung: "Weg der Gestaltwandlung",
  "Drittes Auge": "Weg der Hellsicht",
  Zeichenmagie: "Weg der Zeichen",
  Steingesang: "Weg der Steine",
  Blutmagie: "Weg des Bluts",
  Todesmagie: "Weg des Todes"
};

const spell = (
  name: string,
  discipline: SpellDiscipline,
  rank: number,
  effect: string
): Spell => ({ name, discipline, rank, effect });

export const SPELLS: Spell[] = [
  // Allgemeine Zauber
  spell(
    "Magisches Siegel",
    "Allgemein",
    1,
    "Schützt eine Person oder einen Ort vor Magie."
  ),
  spell(
    "Magie entdecken",
    "Allgemein",
    1,
    "Erkennt gewirkte Magie und magisch aufgeladene Gegenstände."
  ),
  spell(
    "Magie bannen",
    "Allgemein",
    2,
    "Stört und schwächt einen gegnerischen Zauber."
  ),
  spell(
    "Magie verschleiern",
    "Allgemein",
    2,
    "Verbirgt das Wirken eines Zaubers vor anderen Magienutzern."
  ),
  spell(
    "Magie binden",
    "Allgemein",
    3,
    "Bindet einen Zauber an einen Gegenstand, sodass er später ausgelöst werden kann."
  ),
  spell(
    "Übertragung",
    "Allgemein",
    3,
    "Überträgt Willenskraftpunkte zwischen zwei Personen."
  ),

  // Heilungsmagie
  spell(
    "Seelenheilung",
    "Heilung",
    1,
    "Heilt Schaden auf Verstand oder Empathie."
  ),
  spell(
    "Heilende Hände",
    "Heilung",
    1,
    "Heilt Schaden auf Stärke oder Geschicklichkeit."
  ),
  spell(
    "Medizin der Natur",
    "Heilung",
    1,
    "Heilt eine Krankheit oder die Wirkung eines Giftes."
  ),
  spell(
    "Dämon bannen",
    "Heilung",
    2,
    "Fügt einem Dämon Schaden in Höhe der Machtstufe zu."
  ),
  spell(
    "Wunden heilen",
    "Heilung",
    2,
    "Heilt sofort eine kritische Verletzung."
  ),
  spell(
    "Untote bannen",
    "Heilung",
    2,
    "Fügt einem Untoten Schaden in Höhe der Machtstufe zu."
  ),
  spell(
    "Wiederbelebung",
    "Heilung",
    3,
    "Erweckt eine verstorbene Person wieder zum Leben."
  ),
  spell(
    "Gelassenheit",
    "Heilung",
    3,
    "Erzeugt Ruhe und Harmonie und beeinflusst das Verhalten eines Humanoiden."
  ),
  spell(
    "Herr des Wetters",
    "Heilung",
    3,
    "Verändert das Wetter auf dem eigenen Hexfeld."
  ),

  // Gestaltwandlung
  spell(
    "Sprache der Tiere",
    "Gestaltwandlung",
    1,
    "Ermöglicht Gespräche mit Säugetieren."
  ),
  spell(
    "Katzenpfote",
    "Gestaltwandlung",
    1,
    "Ermöglicht lautlose Bewegung und ersetzt einen Heimlichkeitswurf durch automatischen Erfolg."
  ),
  spell(
    "Falkenauge",
    "Gestaltwandlung",
    1,
    "Verleiht die übernatürliche Sehkraft eines Falken."
  ),
  spell(
    "Bestienmeister",
    "Gestaltwandlung",
    2,
    "Übernimmt die Kontrolle über ein wildes oder zahmes Tier."
  ),
  spell(
    "Bärentatze",
    "Gestaltwandlung",
    2,
    "Greift einen Gegner automatisch mit Bärenkraft an."
  ),
  spell(
    "Schnell wie ein Hirsch",
    "Gestaltwandlung",
    2,
    "Ermöglicht schnelles Rennen mit erhöhter Bewegungsrate."
  ),
  spell(
    "Tiergestalt",
    "Gestaltwandlung",
    3,
    "Verwandelt den Zaubernden vollständig in ein Tier."
  ),
  spell(
    "Animalische Emotion",
    "Gestaltwandlung",
    3,
    "Erweckt urtümliche Gefühle wie Wut, Angst oder Faulheit im Geist anderer."
  ),

  // Drittes Auge
  spell(
    "Lichtbringer",
    "Drittes Auge",
    1,
    "Erzeugt helles Licht und vertreibt Schatten in naher Entfernung."
  ),
  spell(
    "Klare Sicht",
    "Drittes Auge",
    1,
    "Ermöglicht übernatürlich scharfes Sehen, auch durch Dunkelheit, Rauch und Nebel."
  ),
  spell(
    "Flüstern des Windes",
    "Drittes Auge",
    1,
    "Verstärkt das Gehör und lässt Geräusche aus großer Entfernung hören."
  ),
  spell(
    "Weitsicht",
    "Drittes Auge",
    2,
    "Ermöglicht einen Blick auf weit entfernte Orte."
  ),
  spell(
    "Wahrer Weg",
    "Drittes Auge",
    2,
    "Gibt einen Hinweis darauf, welche Entscheidung die weiseste ist."
  ),
  spell(
    "Visionen der Vergangenheit",
    "Drittes Auge",
    2,
    "Zeigt Ereignisse, die sich am aktuellen Aufenthaltsort früher abgespielt haben."
  ),
  spell(
    "Weissagung",
    "Drittes Auge",
    3,
    "Ermöglicht eine Séance, um Visionen über die Zukunft zu erhalten."
  ),
  spell(
    "Intuition",
    "Drittes Auge",
    3,
    "Beantwortet eine Ja-oder-Nein-Frage (Ja, Nein oder Vielleicht)."
  ),
  spell(
    "Telepathie",
    "Drittes Auge",
    3,
    "Liest oberflächliche Gedanken oder überträgt eigene Gedanken auf andere."
  ),

  // Zeichenmagie
  spell("Anlocken", "Zeichenmagie", 1, "Zieht ein Opfer durch ein Symbol an."),
  spell(
    "Angst einflößen",
    "Zeichenmagie",
    1,
    "Erzeugt Furcht und verursacht Schaden auf Verstand."
  ),
  spell(
    "Lähmen",
    "Zeichenmagie",
    1,
    "Nimmt dem Opfer abhängig von der Machtstufe Aktionen."
  ),
  spell(
    "Blenden",
    "Zeichenmagie",
    2,
    "Macht das Opfer für einen Tagesabschnitt blind."
  ),
  spell(
    "Illusion",
    "Zeichenmagie",
    2,
    "Erzeugt eine Sinnestäuschung oder verbirgt etwas vor dem Opfer."
  ),
  spell(
    "Ablenkung",
    "Zeichenmagie",
    2,
    "Bringt einen NSC dazu, eine diskrete Aktion zu vergessen oder zu unterlassen."
  ),
  spell(
    "Puppenspieler",
    "Zeichenmagie",
    3,
    "Übernimmt kurzzeitig die vollständige Kontrolle über ein Opfer."
  ),
  spell(
    "Rune der Macht",
    "Zeichenmagie",
    3,
    "Lädt ein Symbol mit Willenskraftpunkten auf, die später zum Zaubern verwendet werden können."
  ),
  spell(
    "Portal",
    "Zeichenmagie",
    3,
    "Öffnet einen Spalt zwischen den Welten und ermöglicht einen Weg hindurch."
  ),

  // Steingesang
  spell(
    "Staub aus der Tiefe",
    "Steingesang",
    1,
    "Erzeugt eine Staubwolke, die die Sicht versperrt und die Flucht erleichtert."
  ),
  spell(
    "Betäuben",
    "Steingesang",
    1,
    "Verursacht durch mächtigen Gesang Schaden auf Geschicklichkeit."
  ),
  spell(
    "Stimme des Berges",
    "Steingesang",
    1,
    "Ermöglicht Gespräche mit einem Berg über vergangene oder gegenwärtige Ereignisse."
  ),
  spell(
    "Steinschmied",
    "Steingesang",
    2,
    "Formt Stein zu groben Konstruktionen wie Mauern, Brücken oder Treppen."
  ),
  spell(
    "Felsensturm",
    "Steingesang",
    2,
    "Schleudert Steine auf einen Gegner und verursacht Schaden auf Stärke."
  ),
  spell(
    "Verwittern",
    "Steingesang",
    2,
    "Lässt Stein verwittern und zerstört Mauern oder Befestigungen."
  ),
  spell(
    "Erdbeben",
    "Steingesang",
    3,
    "Lässt den Boden beben, zerstört Konstruktionen oder verursacht Schaden."
  ),
  spell(
    "Eisenlied",
    "Steingesang",
    3,
    "Erschafft Waffen und andere Gegenstände aus Metall oder verändert Metallgegenstände."
  ),
  spell(
    "Golem beschwören",
    "Steingesang",
    3,
    "Erschafft einen Golem aus Stein, der Befehle ausführt."
  ),

  // Blutmagie
  spell(
    "Feuerwandler",
    "Blutmagie",
    1,
    "Schützt vollständig vor Hitze und Kälte sowie vor Feuerschaden."
  ),
  spell(
    "Aufstacheln",
    "Blutmagie",
    1,
    "Erweckt starke Gefühle wie Wollust, Furcht oder Zorn im Opfer."
  ),
  spell(
    "Dämon binden",
    "Blutmagie",
    2,
    "Unterwirft eine dämonische Kreatur dem eigenen Willen."
  ),
  spell(
    "Blutband",
    "Blutmagie",
    2,
    "Überträgt Attributspunkte zwischen zwei Wesen desselben Volkes."
  ),
  spell(
    "Entflammen",
    "Blutmagie",
    2,
    "Erhitzt das Blut des Opfers und setzt es in Brand."
  ),
  spell(
    "Blutfluch",
    "Blutmagie",
    3,
    "Belegt ein lebendes humanoides Opfer mit einem Fluch, der Attributsschaden verursacht."
  ),
  spell(
    "Kraft des Blutes",
    "Blutmagie",
    3,
    "Erzeugt zusätzliche Willenskraftpunkte auf Kosten eines lebenden Blutopfers."
  ),
  spell(
    "Seele binden",
    "Blutmagie",
    3,
    "Sperrt die Seele eines Opfers in einem Gefäß ein."
  ),

  // Todesmagie
  spell(
    "Verderben",
    "Todesmagie",
    1,
    "Lässt Nahrung verderben und ungenießbar werden."
  ),
  spell(
    "Grabeskälte",
    "Todesmagie",
    1,
    "Lässt das Opfer unterkühlen und verursacht Schaden auf Stärke und Verstand."
  ),
  spell(
    "Verseuchen",
    "Todesmagie",
    1,
    "Erzeugt eine Krankheit, mit der ein lebendes humanoides Opfer infiziert wird."
  ),
  spell(
    "Aura des Grauens",
    "Todesmagie",
    1,
    "Flößt einem lebenden Humanoiden Furcht ein und verursacht Schaden auf Empathie."
  ),
  spell(
    "Hand des Unheils",
    "Todesmagie",
    2,
    "Greift das Herz eines lebenden Humanoiden an und verursacht Schaden auf Stärke."
  ),
  spell(
    "Tote auferstehen lassen",
    "Todesmagie",
    2,
    "Erweckt tote Humanoide oder Tiere als Untote."
  ),
  spell(
    "Mit den Toten sprechen",
    "Todesmagie",
    2,
    "Ermöglicht Gespräche mit Verstorbenen."
  ),
  spell(
    "Leben stehlen",
    "Todesmagie",
    3,
    "Entzieht Pflanzen und Tieren in der Umgebung Leben und gewinnt dadurch Willenskraftpunkte."
  ),
  spell(
    "Seelenqual",
    "Todesmagie",
    3,
    "Überflutet das Opfer mit schrecklichen Bildern des eigenen Alterns und Sterbens."
  ),
  spell(
    "Last der Jahre",
    "Todesmagie",
    3,
    "Lässt ein lebendes Wesen schlagartig altern."
  )
];

export const findSpell = (spells: Spell[], name: string) =>
  spells.find(spell => spell.name === name);

/** Rang, den der Charakter in der Disziplin hat (Allgemein: höchstes Magietalent). */
export const disciplineRank = (
  discipline: SpellDiscipline,
  talentRanks: Record<string, number>
): number => {
  if (discipline === "Allgemein") {
    return Math.max(0, ...Object.values(talentRanks));
  }
  return talentRanks[DISCIPLINE_TALENT[discipline]] ?? 0;
};

/** Alle Zauber, deren Rang höchstens dem Rang des passenden Magietalents entspricht. */
export const availableSpells = (
  spells: Spell[],
  talentRanks: Record<string, number>
): Spell[] =>
  spells.filter(
    spell => spell.rank <= disciplineRank(spell.discipline, talentRanks)
  );
