import type { ArtifactDie } from "./roll";

export type TalentCategory = "kin" | "profession" | "general";

export interface TalentLevel {
  level: number;
  effect: string;
  /** Artefaktwürfel, den diese Stufe gewährt (W8/W10/W12). */
  artifact?: ArtifactDie;
}

export interface Talent {
  name: string;
  category: TalentCategory;
  requirement?: string;
  magical?: boolean;
  levels: TalentLevel[];
}

/** Wert plus noch nicht bestätigte Steigerung. */
export interface TalentRow {
  name: string;
  level: number;
  draft: number;
  hasTeacher: boolean;
}

/** EP-Kosten einer Steigerung: 3 x neue Stufe. */
export const talentRaiseCost = (newLevel: number) => newLevel * 3;

/** Kumulierte Kosten von `from` (exklusiv) bis `to` (inklusive).
 *  `magicFactor` wirkt nur auf den Schritt 0→1 (Lehrer-Regel). */
export const talentRaiseTotal = (from: number, to: number, magicFactor = 1) => {
  let total = 0;
  for (let level = from + 1; level <= to; level++) {
    total += talentRaiseCost(level) * (level === 1 ? magicFactor : 1);
  }
  return total;
};

// Zauberdisziplin-Talent: Zugang zu Zaubern bis zur eigenen Stufe
const magicPath = (
  name: string,
  requirement: string,
  discipline: string
): Talent => ({
  name,
  category: "profession",
  requirement,
  magical: true,
  levels: [1, 2, 3].map(level => ({
    level,
    effect: `${discipline} bis Zauberstufe ${level}.`
  }))
});

const KIN_TALENTS: Talent[] = [
  {
    name: "Anpassungsfähig",
    category: "kin",
    requirement: "Menschen",
    levels: [
      {
        level: 1,
        effect:
          "Für 1 WP vor einem Fertigkeitswurf darfst du den Wurf mit einer anderen plausiblen Fertigkeit ausführen."
      }
    ]
  },
  {
    name: "Innere Ruhe",
    category: "kin",
    requirement: "Elfen",
    levels: [
      {
        level: 1,
        effect:
          "1 WP und ein ungestörter Tagesabschnitt Meditation heilen allen Attributsschaden und alle kritischen Verletzungen (außer abgetrennten Gliedmaßen)."
      }
    ]
  },
  {
    name: "Die Macht des Geistes",
    category: "kin",
    requirement: "Halbelfen",
    levels: [
      {
        level: 1,
        effect:
          "Beim Ausgeben von WP zählt der erste WP als zwei (erhöht zugleich die Gefahr eines magischen Missgeschicks)."
      }
    ]
  },
  {
    name: "Felsbeißer",
    category: "kin",
    requirement: "Zwerge",
    levels: [
      {
        level: 1,
        effect:
          "Jeder ausgegebene WP erlaubt dir, einen Würfelwurf ein weiteres Mal zu strapazieren."
      }
    ]
  },
  {
    name: "Schwer zu fassen",
    category: "kin",
    requirement: "Halblinge",
    levels: [
      {
        level: 1,
        effect:
          "Im Kampf entfernt jeder ausgegebene WP ein Erfolgssymbol aus einem körperlichen Angriff gegen dich."
      }
    ]
  },
  {
    name: "Jagdinstinkte",
    category: "kin",
    requirement: "Wolfsmensch",
    levels: [
      {
        level: 1,
        effect:
          "Beute bestimmen; die WP geben die Tage der Verfolgung an. Im Kampf +1 Schaden je WP gegen die Beute, bis sie Gebrochen ist."
      }
    ]
  },
  {
    name: "Unbezwingbar",
    category: "kin",
    requirement: "Orks",
    levels: [
      {
        level: 1,
        effect:
          "Als Gebrochener: jeder WP gibt 1 Punkt im gebrochenen Attribut zurück. Kritische Verletzungen bleiben."
      }
    ]
  },
  {
    name: "Nachtaktiv",
    category: "kin",
    requirement: "Goblins",
    levels: [
      {
        level: 1,
        effect:
          "Im Dunkeln sehen; bei Heimlichkeitswürfen im Dunkeln werden ausgegebene WP automatisch zu Erfolgen (auch nach dem Wurf)."
      }
    ]
  }
];

const PROFESSION_TALENTS: Talent[] = [
  magicPath("Weg der Heilung", "Druide", "Heilung"),
  magicPath("Weg der Gestaltwandlung", "Druide", "Gestaltwandlung"),
  magicPath("Weg der Hellsicht", "Druide", "Drittes Auge"),

  {
    name: "Weg der Klinge",
    category: "profession",
    requirement: "Kämpfer",
    levels: [
      {
        level: 1,
        effect:
          "Nahkampftreffer: 1 WP → der Angriff ignoriert Rüstung und natürliche Panzerung."
      },
      {
        level: 2,
        effect:
          "Alle Aktionen verbraucht: 1 WP → sofort ein weiterer Nahkampfangriff."
      },
      {
        level: 3,
        effect:
          "Treffer: WP → +1 Schaden je WP (vor dem Rüstungswurf des Gegners festlegen)."
      }
    ]
  },
  {
    name: "Weg des Feindes",
    category: "profession",
    requirement: "Kämpfer",
    levels: [
      {
        level: 1,
        effect:
          "1 WP beim Kombinieren: der Gegner wählt zuerst und offenbart eine Karte (er entscheidet welche)."
      },
      {
        level: 2,
        effect: "Du entscheidest, welche seiner beiden Karten er zeigt."
      },
      {
        level: 3,
        effect:
          "Der Gegner offenbart beide Karten, bevor du deine Aktionen wählst."
      }
    ]
  },
  {
    name: "Weg des Schildes",
    category: "profession",
    requirement: "Kämpfer",
    levels: [
      {
        level: 1,
        effect:
          "Freund in naher Reichweite wird angegriffen: 1 WP → normal parieren (zählt als Aktion)."
      },
      {
        level: 2,
        effect: "1 WP → die Parade kostet keine Aktion (mehrfach möglich)."
      },
      {
        level: 3,
        effect:
          "Nach erfolgreicher Parade: WP → −1 Schaden je WP (vor dem Rüstungswurf festlegen)."
      }
    ]
  },

  {
    name: "Weg des Pfeils",
    category: "profession",
    requirement: "Jäger",
    levels: [
      {
        level: 1,
        effect:
          "Fernkampftreffer: 1 WP → ignoriert Rüstung und natürliche Panzerung."
      },
      {
        level: 2,
        effect:
          "Alle Aktionen verbraucht: 1 WP → sofort ein weiterer Fernkampfangriff (Waffe vorbereitet)."
      },
      {
        level: 3,
        effect:
          "Treffer: WP → +1 Schaden je WP (vor dem Rüstungswurf festlegen)."
      }
    ]
  },
  {
    name: "Weg des Tieres",
    category: "profession",
    requirement: "Jäger",
    levels: [
      {
        level: 1,
        effect:
          "1 WP → dein Tier kundschaftet einen nahen Ort aus und warnt dich vor Gefahren."
      },
      {
        level: 2,
        effect:
          "Gebrochen: jeder WP stellt 1 Punkt im auf 0 gesunkenen Attribut wieder her."
      },
      {
        level: 3,
        effect: "1 WP → dein Tier kämpft eine Runde lang mit deiner Initiative."
      }
    ]
  },
  {
    name: "Weg des Waldes",
    category: "profession",
    requirement: "Jäger",
    levels: [
      {
        level: 1,
        effect:
          "Sammeln/Jagen/Vorangehen: 1 WP → automatischer Erfolg (auch nach einem misslungenen Wurf)."
      },
      {
        level: 2,
        effect: "Unterkühlung ertragen: 1 WP → automatischer Erfolg."
      },
      { level: 3, effect: "1 WP → einen ganzen Tag ohne Essen und Trinken." }
    ]
  },

  {
    name: "Weg des Lobgesangs",
    category: "profession",
    requirement: "Barde",
    levels: [
      {
        level: 1,
        effect:
          "Gebrochener Gefährte in kurzer Reichweite: jeder WP stellt 1 Punkt im auf 0 gesunkenen Attribut wieder her."
      },
      {
        level: 2,
        effect:
          "Gefährten in kurzer Reichweite (Anzahl = WP) erhalten je 1 Punkt in einem gewählten Attribut zurück."
      },
      {
        level: 3,
        effect:
          "Ein Gefährte in weiter Reichweite erhält die ausgegebenen WP (nicht mit Die Macht des Geistes kombinierbar)."
      }
    ]
  },
  {
    name: "Weg des Liedes",
    category: "profession",
    requirement: "Barde",
    levels: [
      {
        level: 1,
        effect:
          "WP → bindet die Aufmerksamkeit in naher Reichweite; Auskundschaften-Malus = WP. Im Kampf wirkungslos."
      },
      {
        level: 2,
        effect: "Wie Stufe 1; das Publikum zahlt bis zu WP Silbermünzen."
      },
      {
        level: 3,
        effect:
          "1 Punkt Stärkeschaden je WP, auf nahe Gegner verteilbar; Widerstand mit Menschenkenntnis. Keine Wirkung gegen Monster."
      }
    ]
  },
  {
    name: "Weg des Kriegsschreis",
    category: "profession",
    requirement: "Barde",
    levels: [
      {
        level: 1,
        effect:
          "Gefährten in kurzer Reichweite +1 auf Angriffe je WP in dieser Kampfrunde."
      },
      {
        level: 2,
        effect:
          "Feinde in kurzer Reichweite −1 auf Nahkampfangriffe je WP bis zu deinem nächsten Zug."
      },
      {
        level: 3,
        effect:
          "Ein Gegner in kurzer Reichweite: 1 Punkt Verstandesschaden je WP; Widerstand mit Menschenkenntnis."
      }
    ]
  },

  {
    name: "Weg der Schätze",
    category: "profession",
    requirement: "Händler",
    levels: [
      {
        level: 1,
        effect:
          "Beim Kauf senkt jeder WP den Preis um ein Fünftel (maximal vier WP pro Gegenstand)."
      },
      {
        level: 2,
        effect:
          "1 WP → Verbreitungswurf für einen ungewöhnlichen, 2 WP für einen seltenen Gegenstand gelingt automatisch."
      },
      {
        level: 3,
        effect:
          "1 WP beim Durchsuchen → alle Geheimtüren und verborgenen Schätze im Raum finden."
      }
    ]
  },
  {
    name: "Weg der Worte",
    category: "profession",
    requirement: "Händler",
    levels: [
      {
        level: 1,
        effect:
          "1 WP im Gespräch → die Spielleitung sagt, ob der NSC lügt (nicht worüber)."
      },
      {
        level: 2,
        effect:
          "NSC manipulieren: 1 WP → automatischer Erfolg (auch nach einem Fehlschlag)."
      },
      {
        level: 3,
        effect:
          "1 WP → keine Gegenleistung nötig; das Ziel kann dich nicht mehr angreifen."
      }
    ]
  },
  {
    name: "Weg der vielen Dinge",
    category: "profession",
    requirement: "Händler",
    levels: [
      {
        level: 1,
        effect:
          "1 WP → ein beliebiger Gegenstand aus der Handelswarenliste (nicht schwer, höchstens 1 Silber pro WP)."
      },
      { level: 2, effect: "Zusätzlich eine Waffe aus der Waffentabelle." },
      { level: 3, effect: "Der Gegenstand darf bis zu 1 Gold pro WP kosten." }
    ]
  },

  {
    name: "Weg des Gefährten",
    category: "profession",
    requirement: "Reiter",
    levels: [
      {
        level: 1,
        effect:
          "Gebrochen: 1 WP → dein Pferd bleibt bei dir und verteidigt dich."
      },
      {
        level: 2,
        effect:
          "Gebrochen: jeder WP stellt 1 Punkt im auf 0 gesunkenen Attribut wieder her."
      },
      {
        level: 3,
        effect:
          "Im Sattel: 1 WP → dein Pferd führt direkt nach deiner Aktion einen Nahkampfangriff aus."
      }
    ]
  },
  {
    name: "Weg des Ritters",
    category: "profession",
    requirement: "Reiter",
    levels: [
      {
        level: 1,
        effect:
          "Initiative: für jeden WP eine zusätzliche Karte ziehen und die beste wählen."
      },
      {
        level: 2,
        effect:
          "Beritten: je WP einen Erfolg im Angriffswurf eines Gegners negieren."
      },
      {
        level: 3,
        effect:
          "Berittener Nahkampftreffer: WP → +1 Schaden je WP (vor dem Rüstungswurf festlegen)."
      }
    ]
  },
  {
    name: "Weg der Ebenen",
    category: "profession",
    requirement: "Reiter",
    levels: [
      {
        level: 1,
        effect:
          "Je WP ein zusätzliches Hexfeld pro Tagesabschnitt auf normalem Gelände (schwieriges Gelände: 2 WP pro Feld)."
      },
      {
        level: 2,
        effect: "Beritten: 1 WP → ohne Wurf aus dem Kampf entkommen."
      },
      {
        level: 3,
        effect: "Je WP +1 Bewegungsstufe deines Reittiers für eine Runde."
      }
    ]
  },

  {
    name: "Weg der Maske",
    category: "profession",
    requirement: "Schurke",
    levels: [
      {
        level: 1,
        effect:
          "1 WP und kurze Vorbereitung → Aussehen einer Person gleichen Geschlechts und Volkes annehmen (Menschenkenntnis durchschaut)."
      },
      { level: 2, effect: "Zusätzlich Stimme und Körpersprache imitieren." },
      { level: 3, effect: "Auch das Aussehen anderen Geschlechts oder Volkes." }
    ]
  },
  {
    name: "Weg des Meuchlers",
    category: "profession",
    requirement: "Schurke",
    levels: [
      { level: 1, effect: "Hinterhältiger Angriff: WP → +1 Schaden je WP." },
      {
        level: 2,
        effect:
          "1 WP → aus jeder Fessel befreien oder durch eine enge Öffnung zwängen."
      },
      {
        level: 3,
        effect:
          "1 WP → einen Gegner per Hypnose zu einer zeitlich festgelegten Handlung bringen."
      }
    ]
  },
  {
    name: "Weg des Gifts",
    category: "profession",
    requirement: "Schurke",
    levels: [
      {
        level: 1,
        effect: "WP → eine Dosis Schadensgift ziehen; Wirksamkeit = 3 × WP."
      },
      { level: 2, effect: "Auch eine andere Giftart wählen." },
      { level: 3, effect: "Das Gift ohne Aktion auf einer Waffe anbringen." }
    ]
  },

  magicPath("Weg des Bluts", "Zauberer", "Blutmagie"),
  magicPath("Weg des Todes", "Zauberer", "Todesmagie"),
  magicPath("Weg der Zeichen", "Zauberer", "Zeichenmagie"),
  magicPath("Weg der Steine", "Zauberer", "Steingesang")
];

const GENERAL_TALENTS: Talent[] = [
  {
    name: "Axtkämpfer",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Angriffswürfe mit einer Axt." },
      {
        level: 2,
        effect:
          "Mit einer Axt mindestens 1 Schaden → automatische kritische Verletzung (Schnittwunde). Keine Wirkung gegen Tiere oder Monster."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf jeden Angriff mit einer Axt.",
        artifact: 8
      }
    ]
  },
  {
    name: "Baumeister",
    category: "general",
    levels: [
      { level: 1, effect: "Aufwendige Anlagen in deiner Festung errichten." },
      { level: 2, effect: "+1 auf Würfe zum Errichten von Anlagen." },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf Würfe zum Errichten von Anlagen.",
        artifact: 8
      }
    ]
  },
  {
    name: "Bedrohlich",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Beim Bedrohen Kraft statt Manipulation; das Ziel kann keine Gegenleistung verlangen, darf aber angreifen."
      },
      { level: 2, effect: "+1 auf Kraftwürfe beim Bedrohen." },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf Kraftwürfe beim Bedrohen.",
        artifact: 8
      }
    ]
  },
  {
    name: "Beidhändig",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Zusätzlicher Angriff pro Runde mit der Zweitwaffe (leicht) als schnelle Aktion, mit −2."
      },
      { level: 2, effect: "Die Zweitwaffe darf normal sein." },
      { level: 3, effect: "Kein −2-Malus mehr." }
    ]
  },
  {
    name: "Berittener Kämpfer",
    category: "general",
    levels: [
      { level: 1, effect: "Kurzbogen oder Schleuder vom Reittier abschießen." },
      { level: 2, effect: "+1 auf Nahkampfangriffe vom Reittier aus." },
      {
        level: 3,
        effect:
          "Berittener Sturmangriff: Nahkampfangriff mit einem W8-Artefaktwürfel.",
        artifact: 8
      }
    ]
  },
  {
    name: "Berserker",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Gebrochen: nächster Zug gibt so viele Punkte zurück wie die Berserker-Stufe. Muss sofort den nächsten Gegner angreifen; immun gegen Manipulation, +1 Nahkampfschaden; bis erneut Gebrochen."
      },
      {
        level: 2,
        effect:
          "Wie Stufe 1 (Punkte im gebrochenen Attribut entsprechen der Stufe)."
      },
      {
        level: 3,
        effect:
          "Wie Stufe 1 (Punkte im gebrochenen Attribut entsprechen der Stufe)."
      }
    ]
  },
  {
    name: "Blitzschnell",
    category: "general",
    levels: [
      {
        level: 1,
        effect: "Initiative: zwei Karten ziehen statt einer und eine wählen."
      },
      { level: 2, effect: "Drei statt einer Karte ziehen." },
      { level: 3, effect: "Vier statt einer Karte ziehen." }
    ]
  },
  {
    name: "Bogner",
    category: "general",
    levels: [
      {
        level: 1,
        effect: "Mit Handwerk Fernkampfwaffen mit normalen Werten herstellen."
      },
      {
        level: 2,
        effect:
          "Fernkampfwaffen mit +1 Waffenbonus (doppelte Zeit, −2 auf den Wurf)."
      },
      {
        level: 3,
        effect:
          "Fernkampfwaffen mit +2 Waffenbonus (vierfache Zeit, −4 auf den Wurf)."
      }
    ]
  },
  {
    name: "Drachentöter",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf alle Angriffe gegen Monster." },
      {
        level: 2,
        effect: "Angriffe gegen Monster verursachen 1 zusätzlichen Schaden."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf Angriffe gegen Monster.",
        artifact: 8
      }
    ]
  },
  {
    name: "Fester Griff",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Entwaffnen erfordert ein zusätzliches Erfolgssymbol (zwei bei Einhand-, drei bei Zweihandwaffe)."
      },
      {
        level: 2,
        effect:
          "Entwaffnen erfordert zwei zusätzliche Erfolge (drei Einhand, vier Zweihand)."
      },
      { level: 3, effect: "Du kannst nicht entwaffnet werden." }
    ]
  },
  {
    name: "Fischer",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Überleben, wenn du fischst." },
      { level: 2, effect: "Ein Tagesabschnitt Fischen zählt als Ausruhen." },
      { level: 3, effect: "Du fängst die doppelte Menge Fisch." }
    ]
  },
  {
    name: "Flinke Füße",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Einmal pro Kampfrunde zusätzlich Ausweichen, ohne eine Aktion aufzuwenden."
      },
      { level: 2, effect: "+1 beim Ausweichen." },
      {
        level: 3,
        effect:
          "Beliebig oft pro Runde ausweichen, aber nur einmal pro Angriff; nur das erste zählt als Aktion."
      }
    ]
  },
  {
    name: "Furchtlos",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Menschenkenntnis als Rüstung gegen Furchtangriffe; jeder Erfolg negiert einen Erfolg, ohne Aktion."
      },
      {
        level: 2,
        effect:
          "Du entscheidest, ob Furchtschaden Verstand oder Empathie trifft."
      },
      { level: 3, effect: "Immun gegen Furchtangriffe." }
    ]
  },
  {
    name: "Gerber",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Mit Handwerk bis zu W6 Felle zu Leder (Misserfolg zerstört sie). Lederrüstungen mit normalen Werten herstellen."
      },
      {
        level: 2,
        effect: "Lederrüstungen mit +1 Rüstungsbonus (doppelte Zeit, −2)."
      },
      {
        level: 3,
        effect: "Lederrüstungen mit +2 Rüstungsbonus (vierfache Zeit, −4)."
      }
    ]
  },
  {
    name: "Giftmischer",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Mit Handwerk Gifte brauen; Wirksamkeit +1 je Erfolg nach dem ersten."
      },
      { level: 2, effect: "+1 auf alle Würfe zum Brauen von Giften." },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf alle Würfe zum Brauen von Giften.",
        artifact: 8
      }
    ]
  },
  {
    name: "Glückspilz",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Bei einer kritischen Verletzung erneut würfeln; der niedrigere Wurf zählt."
      },
      {
        level: 2,
        effect: "Wie Stufe 1; außerdem den W66-Wurf umdrehen dürfen."
      },
      {
        level: 3,
        effect:
          "Bei einer kritischen Verletzung einen beliebigen Eintrag der Liste wählen. (Hebt Scharfrichter auf.)"
      }
    ]
  },
  {
    name: "Hammerkämpfer",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Angriffswürfe mit stumpfen Nahkampfwaffen." },
      {
        level: 2,
        effect:
          "Angriffe mit stumpfen Waffen verursachen mindestens 1 Schaden, auch wenn Rüstung alles abwehrt."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf jeden Angriff mit einer stumpfen Waffe.",
        artifact: 8
      }
    ]
  },
  {
    name: "Jagdmeister",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Überleben beim Jagen während einer Reise." },
      { level: 2, effect: "Ein Tagesabschnitt Jagen zählt als Ausruhen." },
      {
        level: 3,
        effect: "Bei der Jagd zwei W6 würfeln und eines der Ergebnisse wählen."
      }
    ]
  },
  {
    name: "Kaltblütig",
    category: "general",
    levels: [
      { level: 1, effect: "Todesstoß ausführen, ohne würfeln zu müssen." },
      {
        level: 2,
        effect: "Wie Stufe 1, aber ohne WP und ohne Empathieschaden."
      },
      {
        level: 3,
        effect: "Wie Stufe 2; außerdem 1 verlorenen Empathiepunkt zurück."
      }
    ]
  },
  {
    name: "Koch",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Du kannst bis zu W6 Einheiten Gemüse, Fleisch oder Fisch in Nahrung umwandeln. Kochen benötigt ein Feuer und einen Tagesabschnitt; in einer richtigen Küche kannst du pro Tagesabschnitt bis zu zwölf Einheiten verarbeiten. Das Gericht ist so köstlich, dass jeder, der davon isst, sofort 1 verlorenen Empathiepunkt zurückerhält."
      }
    ]
  },
  {
    name: "Kräuterkundler",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Überleben beim Sammeln." },
      { level: 2, effect: "Ein Tagesabschnitt Sammeln zählt als Ausruhen." },
      { level: 3, effect: "Du findest die doppelte Menge Gemüse." }
    ]
  },
  {
    name: "Kundschafter",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Überleben beim Vorangehen." },
      { level: 2, effect: "Ein Tagesabschnitt Vorangehen zählt als Ausruhen." },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf Überleben beim Vorangehen.",
        artifact: 8
      }
    ]
  },
  {
    name: "Messerkämpfer",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Angriffswürfe mit Messer oder Dolch." },
      {
        level: 2,
        effect: "Mit Messer oder Dolch zu stechen ist eine schnelle Aktion."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf jeden Angriff mit Messer oder Dolch.",
        artifact: 8
      }
    ]
  },
  {
    name: "Packesel",
    category: "general",
    levels: [
      {
        level: 1,
        effect: "Zwei zusätzliche Gegenstände tragen, ohne überladen zu sein."
      },
      { level: 2, effect: "Fünf zusätzliche Gegenstände." },
      { level: 3, effect: "Zehn zusätzliche Gegenstände." }
    ]
  },
  {
    name: "Quartiermeister",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Überleben beim Aufschlagen eines Lagers." },
      {
        level: 2,
        effect:
          "Im Lager erhält die Ausschau haltende Person +2 auf Auskundschaften."
      },
      {
        level: 3,
        effect:
          "W8-Artefaktwürfel auf Überleben beim Aufschlagen eines Lagers.",
        artifact: 8
      }
    ]
  },
  {
    name: "Raufbold",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf alle waffenlosen Angriffe." },
      {
        level: 2,
        effect:
          "Kopfstoß als gewöhnlicher unbewaffneter, aber schneller Angriff."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf alle unbewaffneten Angriffe.",
        artifact: 8
      }
    ]
  },
  {
    name: "Scharfe Zunge",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Beim Manipulieren verursacht jeder Erfolg über das Nötige 1 Empathieschaden."
      },
      { level: 2, effect: "+1 auf Manipulation, wenn du beleidigst." },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf Manipulation, wenn du beleidigst.",
        artifact: 8
      }
    ]
  },
  {
    name: "Scharfrichter",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Bei einer zugefügten kritischen Verletzung erneut würfeln; der höhere Wurf zählt."
      },
      {
        level: 2,
        effect: "Wie Stufe 1; außerdem den W66-Wurf umdrehen dürfen."
      },
      {
        level: 3,
        effect:
          "Bei einer kritischen Verletzung einen beliebigen Eintrag der Liste wählen. (Hebt Glückspilz auf.)"
      }
    ]
  },
  {
    name: "Scharfschütze",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Angriffswürfe mit Bogen oder Armbrust." },
      {
        level: 2,
        effect:
          "Ohne Mali mit Bogen oder Armbrust auf kurzer oder weiter Reichweite schießen."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf jeden Angriff mit Bogen oder Armbrust.",
        artifact: 8
      }
    ]
  },
  {
    name: "Schildkämpfer",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Paraden mit einem Schild." },
      {
        level: 2,
        effect: "Mit dem Schild als schnelle Aktion zuschlagen (Schaden 1)."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf jede Parade mit einem Schild.",
        artifact: 8
      }
    ]
  },
  {
    name: "Schlossknacker",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Fingerfertigkeit beim Schloss knacken." },
      {
        level: 2,
        effect:
          "Mit Fingerfertigkeit aus Ketten oder Fesseln entkommen, auch wenn selbst gefesselt."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf den Wurf zum Schlösserknacken.",
        artifact: 8
      }
    ]
  },
  {
    name: "Schmerzresistent",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Bei genau 1 Schaden durch einen Nahkampfangriff verlierst du deinen nächsten Angriff nicht."
      },
      {
        level: 2,
        effect: "Du verlierst nie deinen Angriff aufgrund von Schmerz."
      },
      {
        level: 3,
        effect:
          "Für jeden Stärkeschaden erhältst du 1 verlorenen Punkt Geschicklichkeit, Verstand oder Empathie zurück."
      }
    ]
  },
  {
    name: "Schmied",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Mit Handwerk Nahkampfwaffen, Schilde und Metallrüstungen mit normalen Werten herstellen; Eisenerz zu Eisen verarbeiten."
      },
      {
        level: 2,
        effect: "+1 Waffenbonus bzw. Rüstungsschutz (doppelte Zeit, −2)."
      },
      {
        level: 3,
        effect: "+2 Waffenbonus bzw. Rüstungsschutz (vierfache Zeit, −4)."
      }
    ]
  },
  {
    name: "Schneider",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Mit Handwerk bis zu W6 Wolle zu Stoff (Misserfolg zerstört sie); Kleidung gewöhnlicher Qualität herstellen."
      },
      {
        level: 2,
        effect: "Kleidung besserer Qualität (doppelter Preis, −2 auf den Wurf)."
      },
      {
        level: 3,
        effect: "Kleidung herausragender Qualität (vierfacher Preis, −4)."
      }
    ]
  },
  {
    name: "Schneller Schütze",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Bogen oder Schleuder müssen vor dem Schießen nicht vorbereitet werden (nicht Armbrüste)."
      },
      {
        level: 2,
        effect: "Mit einer Fernkampfwaffe schießen und gleichzeitig rennen."
      },
      {
        level: 3,
        effect:
          "Schießen ist eine schnelle Aktion; bis zu zweimal pro Runde schießen."
      }
    ]
  },
  {
    name: "Schnellziehen",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Eine leichte Waffe ohne Aktion ziehen (auch vom Boden aufheben)."
      },
      { level: 2, effect: "Wie Stufe 1, aber auch mit normalen Waffen." },
      { level: 3, effect: "Wie Stufe 2, aber auch mit schweren Waffen." }
    ]
  },
  {
    name: "Schwertkämpfer",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Angriffswürfe mit einem Schwert." },
      {
        level: 2,
        effect:
          "Mit einer Aktion zwei Gegner gleichzeitig angreifen (getrennt würfeln)."
      },
      {
        level: 3,
        effect:
          "W8-Artefaktwürfel auf jeden Angriff und jede Parade mit einem Schwert.",
        artifact: 8
      }
    ]
  },
  {
    name: "Sechster Sinn",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "+1 auf Auskundschaften gegen einen Hinterhalt oder Hinterhältigen Angriff."
      },
      {
        level: 2,
        effect:
          "Bei bemerktem Hinterhalt zusätzlich Anzahl, Volk und Waffen der Angreifer erkennen."
      },
      {
        level: 3,
        effect:
          "W8-Artefaktwürfel auf Auskundschaften, um einen Hinterhalt zu bemerken.",
        artifact: 8
      }
    ]
  },
  {
    name: "Seemann",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Überleben beim Vorangehen auf See." },
      {
        level: 2,
        effect: "Ein Tagesabschnitt Vorangehen auf See zählt als Ausruhen."
      },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf Überleben beim Vorangehen auf See.",
        artifact: 8
      }
    ]
  },
  {
    name: "Speerkämpfer",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "+1 auf Angriffswürfe mit Speer, Pike, Hellebarde oder Dreizack."
      },
      {
        level: 2,
        effect:
          "Angriff, wenn ein Gegner von naher Reichweite auf Armeslänge kommt (unterbricht die Initiative)."
      },
      {
        level: 3,
        effect:
          "W8-Artefaktwürfel auf jeden Angriff mit Speer, Pike, Hellebarde oder Dreizack.",
        artifact: 8
      }
    ]
  },
  {
    name: "Standfest",
    category: "general",
    levels: [
      {
        level: 1,
        effect: "Zu Boden stoßen erfordert zwei Erfolge statt einem."
      },
      { level: 2, effect: "Du kannst nicht zu Boden gestoßen werden." },
      {
        level: 3,
        effect:
          "Aus liegender Position aufstehen, ohne eine Aktion aufzuwenden."
      }
    ]
  },
  {
    name: "Sturmangriff",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Von naher Reichweite auf Armeslänge bewegen und in derselben Aktion angreifen (langsame Aktion)."
      },
      { level: 2, effect: "+1 auf den Angriff bei einem Sturmangriff." },
      {
        level: 3,
        effect: "W8-Artefaktwürfel auf den Angriff bei einem Sturmangriff.",
        artifact: 8
      }
    ]
  },
  {
    name: "Unbestechlich",
    category: "general",
    levels: [
      {
        level: 1,
        effect: "Wenn jemand dich manipuliert, +1 auf Menschenkenntnis."
      },
      {
        level: 2,
        effect:
          "W8-Artefaktwürfel, wenn jemand versucht, dich zu manipulieren.",
        artifact: 8
      },
      { level: 3, effect: "Du kannst nicht manipuliert werden." }
    ]
  },
  {
    name: "Verteidiger",
    category: "general",
    levels: [
      {
        level: 1,
        effect:
          "Eine zusätzliche Parade pro Kampfrunde, die keine Aktion kostet."
      },
      { level: 2, effect: "+1 auf alle Paraden." },
      {
        level: 3,
        effect:
          "Beliebig oft pro Runde parieren, aber nur einmal pro Angriff; nur die erste zählt als Aktion."
      }
    ]
  },
  {
    name: "Wanderer",
    category: "general",
    levels: [
      { level: 1, effect: "+1 auf Ausdauer bei einem Gewaltmarsch." },
      {
        level: 2,
        effect: "Ausdauerwürfe bei einem Gewaltmarsch gelingen automatisch."
      },
      { level: 3, effect: "Ein Tagesabschnitt Marschieren zählt als Ausruhen." }
    ]
  },
  {
    name: "Wurfarm",
    category: "general",
    levels: [
      {
        level: 1,
        effect: "+1 auf Angriffswürfe mit Wurfwaffe oder Schleuder."
      },
      {
        level: 2,
        effect:
          "Angriffe mit Wurfwaffe oder Schleuder haben immer weite Reichweite."
      },
      {
        level: 3,
        effect:
          "W8-Artefaktwürfel auf jeden Angriff mit Wurfwaffe oder Schleuder.",
        artifact: 8
      }
    ]
  }
];

export const TALENTS: Talent[] = [
  ...KIN_TALENTS,
  ...PROFESSION_TALENTS,
  ...GENERAL_TALENTS
];

export const findTalent = (talents: Talent[], name: string) =>
  talents.find(t => t.name === name);

/** Artefaktwürfel der erreichten Talentstufe (Feld `artifact`). */
export const talentArtifactDice = (
  talent: Talent,
  level: number
): ArtifactDie[] => {
  const entry = talent.levels.find(l => l.level === level);
  return entry?.artifact ? [entry.artifact] : [];
};

export const kinTalentFor = (talents: Talent[], kin: string) =>
  talents.find(t => t.category === "kin" && t.requirement === kin);

/** Lernbare Talente (ohne Volkstalente): allgemein + passende Berufstalente. */
export const learnableTalents = (
  talents: Talent[],
  profession: string,
  advanced: boolean
) =>
  talents.filter(
    t =>
      t.category === "general" ||
      (t.category === "profession" &&
        (t.requirement === profession || advanced))
  );
