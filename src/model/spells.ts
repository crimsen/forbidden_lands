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
  /** Reichweite (z. B. „Armeslänge“, „Kurz“, „Extrem“). */
  reach: string;
  /** Dauer (z. B. „Sofortig“, „Ein Zug (15 Minuten)“). */
  duration: string;
  /** Benötigte Komponente; leer, wenn in der Quelle keine genannt ist. */
  component: string;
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
  reach: string,
  duration: string,
  component: string,
  effect: string
): Spell => ({ name, discipline, rank, reach, duration, component, effect });

export const SPELLS: Spell[] = [
  // Allgemeine Zauber
  spell(
    "Magisches Siegel",
    "Allgemein",
    1,
    "Armeslänge",
    "Tagesabschnitt",
    "Stück Kreide",
    "Mit diesem Zauber schützt du eine Person (nicht größer als ein Mensch) oder einen Ort (nicht größer als ein Mensch) vor Magie. Die Machtstufe aller Zauber, die während des aktuellen Tagesabschnitts gegen diesen Ort oder diese Person gewirkt werden, ist um die Machtstufe des Magischen Siegels gesenkt."
  ),
  spell(
    "Magie entdecken",
    "Allgemein",
    1,
    "Kurz",
    "Sofortig",
    "Wünschelrute",
    "Als Zauberer oder Druide spürst du automatisch, wenn jemand in kurzer Entfernung Magie wirkt oder wenn ein Gegenstand, den du hältst, mit magischer Macht aufgeladen ist. Falls du mehr über die gewirkte Magie erfahren willst, musst du den Zauber MAGIE ENTDECKEN wirken. Das Anwenden dieses Zaubers wird auch benötigt, um VERSCHLEIERTE Magie zu entdecken – deine Machtstufe muss in diesem Fall gleich oder höher der Machtstufe des Zaubers MAGIE VERSCHLEIERN sein."
  ),
  spell(
    "Magie bannen",
    "Allgemein",
    2,
    "Kurz",
    "Sofortig",
    "Eisenspäne",
    "Du kannst Zauber stören, die von anderen Magienutzern gewirkt werden. Dieser Zauber ist reaktiv und unterbricht die Reihenfolge der Initiative während der Kampfrunde. Du senkst die Stufe des Zaubers deines Gegners um die Machtstufe deines BANNEN. Falls das Ergebnis null oder niedriger ist, hat der Zauber des Gegners gar keine Wirkung. Ihr müsst beide wie üblich für Überladen und Missgeschicke würfeln. Du musst entscheiden, wie viele WP du für dein BANNEN ausgeben willst, bevor ihr beide würfelt."
  ),
  spell(
    "Magie verschleiern",
    "Allgemein",
    2,
    "Persönlich",
    "Sofortig",
    "Stück Stoff",
    "Falls du unbemerkt einen Zauber wirken willst, musst du deine Magie VERSCHLEIERN. Dies erfordert 1 zusätzlichen Willenskraftpunkt, der aber nicht zur Machtstufe des Zaubers zählt. Einen Zauber zu VERSCHLEIERN gilt nicht als eigene Aktion. Um deinen verschleierten Zauber zu entdecken, muss ein anderer Magienutzer die Gegend aktiv untersuchen, indem er MAGIE ENTDECKEN wirkt."
  ),
  spell(
    "Magie binden",
    "Allgemein",
    3,
    "Persönlich",
    "Unterschiedlich",
    "Schreibfeder oder Meißel",
    "Geschickte Zauberer und Druiden können Zauber in unbelebte Gegenstände binden, um magische Fallen oder mächtige magische Artefakte zu erschaffen. Du wirkst den Zauber wie üblich und entscheidest, wie viele Willenskraftpunkte du ausgibst. Du musst allerdings zusätzliche WP aufwenden, um den Zauber an einen Gegenstand zu binden, statt seine Macht sofort zu entfesseln.\n\nWenn du den Zauber BINDEST, würfel für etwaiges Überladen und Missgeschick. Die zusätzlichen WP modifizieren diesen Wurf, zählen aber nicht zur Machtstufe hinzu.\n\nFalls du 1 zusätzlichen WP ausgibst, hält die Magie für einen Tag an, oder bis der Zauber ausgelöst wird. Falls du 2 zusätzliche WP ausgibst, hält die Magie dauerhaft an, vergeht aber, wenn der Zauber ausgelöst wird. 5 zusätzliche WP auszugeben bindet den Zauber für immer an den gewählten Gegenstand. Er kann künftig einmal pro Tag ausgelöst werden. Dies kostet WP in Höhe der Machtstufe.\n\nDu kannst den Zauber auf jede Art binden, die dir zusagt. Du entscheidest, wie der Zauber ausgelöst wird. Geläufige Methoden sind etwa das Aussprechen einer bestimmten Formel, oder das Öffnen, Zerbrechen oder Werfen des Gegenstands. Falls der Zauber ausgelöst wird, funktioniert er genau so, wie wenn er normal gewirkt worden wäre."
  ),
  spell(
    "Übertragung",
    "Allgemein",
    3,
    "Armeslänge",
    "Sofortig",
    "Ein Tropfen deines Bluts",
    "Du kannst diesen Zauber nutzen, um einer anderen Person ihre Willenskraftpunkte zu stehlen oder deine WP an jemand anderen zu geben. Die Grundkosten des Zaubers betragen 1 WP. Anschließend kannst du so viele WP nehmen oder geben, wie du wünschst. Falls dein Ziel sich gegen die Übertragung wehrt, ist es nicht ganz so einfach – in diesem Fall kannst du maximal so viele WP übertragen, wie die Machtstufe der ÜBERTRAGUNG beträgt. Der WP, mit dem ÜBERTRAGUNG gewirkt wird, wird verbraucht und nicht übertragen."
  ),

  // Heilungsmagie
  spell(
    "Seelenheilung",
    "Heilung",
    1,
    "Armeslänge",
    "Sofortig",
    "Brennende Kerze",
    "Du kannst die Mächte der Natur bündeln, um düstere Seelen zu erleuchten. Du heilst sofort Verstands- oder Empathie-Punkte in Höhe der Machtstufe des Zaubers. Du kannst dich nicht selbst heilen."
  ),
  spell(
    "Heilende Hände",
    "Heilung",
    1,
    "Armeslänge",
    "Sofortig",
    "Lehm",
    "Du heilst Stärke oder Schaden auf Geschicklichkeit, indem du einer verletzten Person die Hände auflegst. Du heilst sofort so viele Punkte, wie die Machtstufe des Zaubers beträgt. Dieser Zauber hat keine Auswirkung auf kritische Verletzungen. Du kannst dich nicht selbst heilen."
  ),
  spell(
    "Medizin der Natur",
    "Heilung",
    1,
    "Armeslänge",
    "Sofortig",
    "Heilkräuter",
    "Du heilst eine Krankheit oder die Wirkung eines Giftes in dir selbst oder jemand anderem. Die Machtstufe des Zaubers muss mindestens so hoch sein wie ein Drittel der Wirksamkeit oder Ansteckungsgefahr, abgerundet."
  ),
  spell(
    "Dämon bannen",
    "Heilung",
    2,
    "Nah",
    "Sofortig",
    "Heiliges Symbol",
    "Dämonische Kreaturen aus anderen Welten wurden in den Verbotenen Lande entfesselt und verheeren sie. Du kennst die Kunst, diese Abscheulichkeiten dorthin zurückzujagen, wo sie hingehören. Dieser Zauber fügt der Stärke eines dämonischen Ziels Schaden in Höhe der Machtstufe zu. Dies gilt auch für Dämonen, die keinen Schaden durch physische Waffen erleiden können. Der Zauber hat keine Auswirkung auf dämonisch verseuchte Kreaturen, nur auf echte Dämonen."
  ),
  spell(
    "Wunden heilen",
    "Heilung",
    2,
    "Armeslänge",
    "Sofortig",
    "Weißes Moos",
    "Du kannst deine magischen Kräfte bündeln, um gebrochene Knochen und blutende Wunden zu heilen. Der Zauber heilt sofort eine kritische Verletzung. Eine tödliche Verletzung erfordert Machtstufe 2. Abgetrennte Gliedmaße können durch diesen Zauber nicht nachwachsen."
  ),
  spell(
    "Untote bannen",
    "Heilung",
    2,
    "Nah",
    "Sofortig",
    "Heiliges Symbol",
    "Tote, die sich aus ihren Gräbern erheben, sind ein Verstoß gegen die Ordnung der Natur und müssen aufgehalten werden. Dieser Zauber fügt der Stärke eines untoten Ziels Schaden in Höhe der Machtstufe zu."
  ),
  spell(
    "Wiederbelebung",
    "Heilung",
    3,
    "Armeslänge",
    "Sofortig",
    "Gegenstand aus dem Besitz des Ziels",
    "Du kannst die Kräfte der Natur kanalisieren, um eine tote Person wieder auferstehen zu lassen – nicht als Untote(r), sondern wieder quicklebendig. Je mehr Zeit seit dem Tod des Ziels vergangen ist, desto schwieriger wird es. Innerhalb desselben Tagesabschnitts ist Machtstufe 1 erforderlich, innerhalb eines ganzen Tages Machtstufe 2 und innerhalb einer Woche Machtstufe 3. Falls mehr als eine Woche vergangen ist, ist die Leiche für eine WIEDERBELEBUNG zu verwest.\n\nEine auferstandene Person verliert permanent einen Punkt Empathie, denn wenn man die Welt jenseits des Schleiers sieht, hat dies tiefschürfende Auswirkungen auf die eigene Weltanschauung."
  ),
  spell(
    "Gelassenheit",
    "Heilung",
    3,
    "Nah",
    "Sofortig",
    "Amulett",
    "Mit diesem Zauber verbreitest du Ruhe und Harmonie, was dir in sozialen Konflikten weiterhilft. Das Opfer des Zaubers wird tun, was du willst, ohne dass du einen Wurf auf MANIPULATION ablegen oder eine Gegenleistung erbringen musst. Alle anderen Beschränkungen für soziale Konflikte gelten weiterhin – zum Beispiel wird das Opfer nicht direkt gegen seine eigenen Interessen handeln. Der Zauber kann nur gegen Humanoide angewendet werden."
  ),
  spell(
    "Herr des Wetters",
    "Heilung",
    3,
    "Extrem",
    "Tagesabschnitt",
    "Feder",
    "Du bist so auf die Mächte der Natur eingestimmt, dass du auf dem Hexfeld, auf dem du dich befindest, eine drastische Änderung des Wetters herbeiführen kannst. Eine kleinere Änderung – von bewölkt zu Regen oder von Windstille zu einer leichten Brise – erfordert Machtstufe 1. Unübliche Wetterphänomene, die aber noch zur Jahreszeit passen – ein Schneesturm im Winter, sengende Hitze im Sommer oder starker Wind und peitschender Regen im Herbst – erfordern Machtstufe 2. Um völlig unnatürliches Wetter herbeizurufen, etwa einen Schneesturm im Sommer oder eine Hitzewelle mitten im Winter, benötigst du Machtstufe 3."
  ),

  // Gestaltwandlung
  spell(
    "Sprache der Tiere",
    "Gestaltwandlung",
    1,
    "Nah",
    "Ein Zug (15 Minuten)",
    "Klaue oder Zahn",
    "Dieser Zauber ermöglicht es dir, mit einem Säugetier zu sprechen. Du kannst eine Anzahl an Fragen in Höhe der Machtstufe des Zaubers stellen. Das Tier kann dir sagen, was es gesehen, gehört oder gerochen hat – doch es nimmt die Welt nicht so wahr wie Humanoide das tun, wodurch das Interpretieren der Antwort oft ein wenig schwer ist. Der Vorteil ist, dass das Tier niemals lügt."
  ),
  spell(
    "Katzenpfote",
    "Gestaltwandlung",
    1,
    "Persönlich",
    "Sofortig",
    "Katzenkralle",
    "Du kannst deine Gedanken mit dem Geist der Katze verschmelzen lassen und dich geräuschlos fortbewegen. Falls du diesen Zauber wirkst, statt auf HEIMLICHKEIT zu würfeln, hast du automatisch Erfolg. Jede Machtstufe gilt als ein x."
  ),
  spell(
    "Falkenauge",
    "Gestaltwandlung",
    1,
    "Extrem",
    "Ein Zug (15 Minuten)",
    "Vogelklaue",
    "Du kannst deine Gedanken mit dem Geist eines Falken verschmelzen lassen, um seine übermenschliche Sehkraft zu gewinnen. Du kannst sämtliche Details bis zu extremer Reichweite sehen, alles von Horizont zu Horizont. Du siehst jede Einzelheit und kannst spezifische Personen erkennen."
  ),
  spell(
    "Bestienmeister",
    "Gestaltwandlung",
    2,
    "Nah",
    "Ein Zug (15 Minuten)",
    "Klaue oder Zahn",
    "Du kannst sowohl wilde als auch zahme Tiere beherrschen. Das Tier kann zum Beispiel von einem Angriff ablassen, einen Feind aufspüren, zu einem von dir gewählten Ort rennen und eine Nachricht überbringen, dich auf ihm reiten lassen oder sogar deine Gegner angreifen. Du kannst kein Tier beherrschen, dessen Stärke höher ist als die doppelte Machtstufe des Zaubers. Die Machtstufe muss 1 Punkt höher sein, falls das Tier aufgeregt, verängstigt oder in einen Kampf verwickelt ist. Falls du ein Tier dazu zwingen willst, etwas zu tun, das nicht in seiner Natur liegt – zum Beispiel Kunststücke durchzuführen – muss die Machtstufe ebenfalls 1 Punkt höher sein. Du kannst nur ein Tier auf einmal beherrschen. Dieser Zauber kann nicht gegen Monster angewendet werden."
  ),
  spell(
    "Bärentatze",
    "Gestaltwandlung",
    2,
    "Armeslänge",
    "Sofortig",
    "Bärenklaue",
    "Du kannst deinen Feind mit der Kraft eines großen Bären angreifen. Du triffst automatisch und richtest Schaden in Höhe der Machtstufe an. Der Gegner kann den Angriff weder PARIEREN noch ihm AUSWEICHEN. Rüstung wirkt jedoch normal."
  ),
  spell(
    "Schnell wie ein Hirsch",
    "Gestaltwandlung",
    2,
    "Persönlich",
    "Sofortig",
    "Hirschgeweih",
    "Du kannst kurze Strecken mit der Geschwindigkeit eines Hirsches RENNEN. Der Zauber erlaubt es dir, mit einer Bewegungsrate in Höhe der Machtstufe plus 1 zu RENNEN (eine Aktion). Das Wirken dieses Zaubers ist keine eigene Aktion. Würfle für Überladen und Missgeschick, direkt vor der eigentlichen Bewegung."
  ),
  spell(
    "Tiergestalt",
    "Gestaltwandlung",
    3,
    "Persönlich",
    "Sofortig",
    "Klaue oder Zahn",
    "Du kannst dich vollständig in die Gestalt eines Tieres verwandeln. Wähle ein Tier aus der Tabelle auf Seite 126 im Spielleiter-Handbuch. Du kannst kein Tier wählen, dessen Stärke höher als die doppelte Machtstufe ist. In Tiergestalt erhältst du die Stärke und Geschicklichkeit des Tiers. Der Nachteil ist, dass du deine Sprachfähigkeit und einen Teil deiner Intelligenz verlierst, wodurch dein Verstand und deine Empathie beide auf 1 sinken, solange du in Tiergestalt bist. Du kannst außerdem die natürlichen Angriffe des Tiers verwenden. Um dich in deine normale Gestalt zurückzuverwandeln, musst du den Zauber erneut wirken."
  ),
  spell(
    "Animalische Emotion",
    "Gestaltwandlung",
    3,
    "Weit",
    "Ein Zug (15 Minuten)",
    "Klaue oder Zahn",
    "Du kannst tiefe, urtümliche Emotionen im Geist anderer Personen erwecken. Die Machtstufe muss mindestens so hoch wie der Verstand des derzeitigen Opfers sein. Du kannst zum Beispiel die Wut eines Ebers, die Faulheit einer Katze oder die Feigheit eines Spatzen herbeiführen. Wie genau das Opfer reagiert, entscheidet die SL. Falls du die Stimmung einer Gruppe auf allgemeinere Weise beeinflussen willst, benötigst du Machtstufe 2 für eine kleine Personengruppe, 3 für eine große Gruppe, 4 für ein ganzes Dorf."
  ),

  // Drittes Auge
  spell(
    "Lichtbringer",
    "Drittes Auge",
    1,
    "Nah",
    "Ein Zug pro Machtstufe",
    "Kurzer Stab (kann wiederverwendet werden)",
    "Du beschwörst ein helles Licht, das alle Schatten in naher Entfernung (also in derselben Zone wie du) vertreibt."
  ),
  spell(
    "Klare Sicht",
    "Drittes Auge",
    1,
    "Extrem",
    "Eine Runde",
    "Lupe",
    "Du kannst deiner Sehkraft übernatürliche Schärfe geben und auf extremer Reichweite Details sehen, als ob du direkt neben dem betroffenen Objekt stündest. Klare Sicht lässt dich auch im Dunkeln sehen, Rauch und Nebel durchdringen und automatisch jegliche Form von Verkleidung oder Gestaltwandlung durchschauen. Du musst freie Sicht auf das haben, was du dir anschauen willst."
  ),
  spell(
    "Flüstern des Windes",
    "Drittes Auge",
    1,
    "Extrem",
    "Ein Zug pro Machtstufe",
    "Trichter oder Muschel",
    "Du verstärkst dein Gehör und kannst einzelne Geräusche auf bis zu extremer Reichweite so klar hören, als stündest du an dem Ort, wo sie entstanden sind. Du musst den Ort sehen, von dem du Geräusche hören willst."
  ),
  spell(
    "Weitsicht",
    "Drittes Auge",
    2,
    "Unterschiedlich",
    "Ein Zug (15 Minuten)",
    "Landkarte",
    "Du kannst dein inneres Auge über weite Entfernungen schweifen lassen, über Ozeane und Land, Berge und Täler, um zu sehen, was dort in diesem Augenblick geschieht. WEITSICHT hilft dir nicht dabei, einen Ort zu finden – du musst wissen, wo er ist, um ihn sehen zu können. Machtstufe 1 lässt dich einen Ort in WEITER Reichweite sehen. Machtstufe 2 reicht über das gesamte Hexfeld, auf dem du dich befindest. Weitere Entfernungen erfordern Machtstufe 3. Einen Ort zu erblicken, an dem du noch nicht warst, erhöht die benötigte Machtstufe um 2. Deine Visionen sind oft bruchstückhaft und kryptisch – die SL entscheidet, was genau du sehen kannst."
  ),
  spell(
    "Wahrer Weg",
    "Drittes Auge",
    2,
    "Persönlich",
    "Sofortig",
    "Waage (kann wiederverwendet werden)",
    "Dieser Zauber kann dich auf den rechten Weg leiten, wenn du eine schwierige Entscheidung treffen musst. Wenn du den Zauber gewirkt hast, muss die SL dir sagen, welche Wahl oder Entscheidung sie für die weiseste hält."
  ),
  spell(
    "Visionen der Vergangenheit",
    "Drittes Auge",
    2,
    "Kurz",
    "Ein Zug (15 Minuten)",
    "Gegenstand aus der Zeit",
    "Du kannst Ereignisse sehen, die an deinem derzeitigen Aufenthaltsort geschehen sind, selbst falls kein lebendes Wesen sich mehr an diese Ereignisse erinnert. Machtstufe 1 lässt dich einen Tag in die Vergangenheit blicken, Machtstufe 2 ein Jahr in die Vergangenheit, Machtstufe 3 lässt dich Jahrhunderte zurückblicken. Deine Visionen sind oft bruchstückhaft und kryptisch – die SL entscheidet, was genau du sehen kannst."
  ),
  spell(
    "Weissagung",
    "Drittes Auge",
    3,
    "Nah",
    "Ein Zug (15 Minuten)",
    "Kristallkugel oder Fischeingeweide",
    "Wenn du eine Séance durchführst, kannst du Visionen der Zukunft sehen. Du stellst der SL Fragen über dich oder jemand anderen, der/die an der Séance teilnimmt. Die SL antwortet, so gut sie kann. Die Antwort muss kurz sein und ist oft mehrdeutig und kryptisch. Sie kann auch als gutes Omen oder drohendes Unheilszeichen erscheinen."
  ),
  spell(
    "Intuition",
    "Drittes Auge",
    3,
    "Persönlich",
    "Sofortig",
    "Relevanter Gegenstand",
    "Du kannst eine kurze Ja-oder-Nein-Frage über ein beliebiges Thema stellen. Die SL muss mit „ja,“ „nein,“ oder „vielleicht“ antworten. Sie darf nicht lügen. Die SL darf „vielleicht“ wählen, selbst wenn sie die Antwort eigentlich kennt, aber glaubt, dass die richtige Antwort das Spiel durcheinanderbringt. Beachte, dass wahr und falsch hier keine objektiven Fakten sind, sondern sich daraus ergeben, wer die Fragen stellt. Die Moral und Ansichten dieser Person können für sie etwas als wahr erscheinen lassen, was für jemand anderen falsch ist."
  ),
  spell(
    "Telepathie",
    "Drittes Auge",
    3,
    "Nah",
    "Ein Zug (15 Minuten)",
    "Gegenstand aus dem Besitz des Opfers",
    "Du kannst einige Minuten lang die oberflächlichen Gedanken einer anderen Person lesen. Tiefer nach Erinnerungen zu graben ist schwerer und erfordert Machtstufe 2 oder noch höher, je nachdem, wie frisch die Erinnerung ist.\n\nDu kannst diesen Zauber auch benutzen, um deine eigenen Gedanken an eine andere Person zu senden. Falls du das Ziel gut kennst, ist in diesem Fall die Reichweite des Zaubers WEIT. Du kannst Gedanken von Schmerz und Leid senden, um dem Verstand oder der Empathie des Ziels Schaden in Höhe der Machtstufe zuzufügen. Keine Wirkung gegen Monster."
  ),

  // Zeichenmagie
  spell(
    "Anlocken",
    "Zeichenmagie",
    1,
    "Kurz",
    "Sofortig",
    "",
    "Das Symbol lockt das Opfer an. Dieses muss einen MENSCHENKENNTNIS-Wurf mit einem Malus in Höhe der Machtstufe würfeln. Falls der Wurf misslingt, muss das Opfer sämtliche normalen Aktionen aufwenden, um bis auf Armeslänge zum Symbol zu rennen (Bonusaktionen aus Talenten können weiterhin wie gewohnt verwendet werden). Falls das Opfer das Symbol erreicht oder das Symbol bewegt wird, bricht die Wirkung ab. Keine Wirkung gegen Monster."
  ),
  spell(
    "Angst einflößen",
    "Zeichenmagie",
    1,
    "Kurz",
    "Sofortig",
    "",
    "Das Symbol erweckt tiefe Furcht im Opfer und fügt dessen Verstand Schaden in Höhe der Machtstufe zu. Keine Wirkung gegen Monster."
  ),
  spell(
    "Lähmen",
    "Zeichenmagie",
    1,
    "Kurz",
    "Sofortig",
    "",
    "Die hypnotisierende Macht des Symbols versetzt deinen Gegner in eine Trance. Auf Machtstufe 1 verliert das Opfer seine schnelle Aktion in dieser Runde (oder in der nächsten Runde, falls es sie schon verbraucht hat). Auf Machtstufe 2 verliert es seine langsame Aktion. Auf Machtstufe 3 verliert es beide Aktionen und auf Machtstufe 4 verliert es außerdem sämtliche Bonusaktionen aus Talenten. Der Zauber hat keine Wirkung gegen Monster."
  ),
  spell(
    "Blenden",
    "Zeichenmagie",
    2,
    "Kurz",
    "Tagesabschnitt",
    "",
    "Das Opfer muss einen MENSCHENKENNTNIS-Wurf mit einem negativen Modifikator in Höhe der Machtstufe würfeln. Falls der Wurf misslingt, blendet das Symbol das Opfer. Die Auswirkung dieser Blindheit ist dieselbe wie totale Dunkelheit. Gegen Opfer ohne Verstand, etwa Tiere, ist die Wirkung automatisch, aber der Zauber hat keine Wirkung gegen Monster."
  ),
  spell(
    "Illusion",
    "Zeichenmagie",
    2,
    "Kurz",
    "Ein Zug (15 Minuten)",
    "",
    "Du bringst das Opfer dazu, etwas zu sehen oder zu hören, das nicht existiert, oder verbirgst etwas vor ihm, das man sonst sehen würde. Ein kleiner Gegenstand erfordert Machtstufe 1, ein Objekt von der Größe eines Menschen Machtstufe 2 und eine Illusion in der Größe eines Hauses Machtstufe 3. Nur eine Person ist betroffen. Das Opfer kann die Illusion mit einem MENSCHENKENNTNIS-Wurf durchschauen, erhält dabei aber einen Malus in Höhe der Machtstufe. Dieser Zauber hat keine Wirkung gegen Monster."
  ),
  spell(
    "Ablenkung",
    "Zeichenmagie",
    2,
    "Kurz",
    "Eine Runde",
    "",
    "Du kannst einen NSC von einer Aktion abhalten. Es muss eine diskrete Aktion sein, etwas, das man durch Zerstreuung vergessen kann. Ein Beispiel wäre, dass eine Wache einen SC durchlässt, ohne dessen Identität zu überprüfen, oder dass jemand seine Schlüssel auf einem Tisch liegen lässt. Der Zauber kann nicht im Kampf verwendet werden."
  ),
  spell(
    "Puppenspieler",
    "Zeichenmagie",
    3,
    "Nah",
    "Eine Runde",
    "",
    "Du übernimmst die komplette Kontrolle über die Handlungen deines Opfers. Das Opfer muss auf MENSCHENKENNTNIS würfeln, mit einem negativen Modifikator in Höhe der Machtstufe. Falls der Wurf misslingt, wird das Opfer zu einer Marionette ohne Kontrolle über den eigenen Körper. Diese Kontrolle hält nur an, bis das Opfer wieder in der Initiativereihenfolge am Zug ist, und deckt eine schnelle und eine langsame Aktion ab. Das Opfer kann keine reaktiven Aktionen oder Bonusaktionen aus Talenten ausführen, ehe die Aktionen des PUPPENSPIELERS ausgeführt wurden. Der Zauber hat keine Wirkung gegen Monster."
  ),
  spell(
    "Rune der Macht",
    "Zeichenmagie",
    3,
    "Armeslänge",
    "Sofortig",
    "",
    "Du kannst ein Symbol mit magischer Macht aufladen. Das Symbol muss auf einen Gegenstand gemalt oder eingeritzt werden. Der Gegenstand wird dann mit einer Anzahl an Willenskraftpunkten in Höhe der Machtstufe aufgeladen. Du kannst das Symbol später verwenden, um Zauber zu wirken, und leerst dabei die gespeicherten Willenskraftpunkte. Du musst die Magie nicht BINDEN, um diesen Zauber zu benutzen. Andere Zauberweber, die in der Kunst der Runen bewandert sind, können deine RUNEN DER MACHT nutzen, falls sie Zugang zu ihnen haben. Behalte sie also für dich!"
  ),
  spell(
    "Portal",
    "Zeichenmagie",
    3,
    "Nah",
    "Tagesabschnitt pro Machtstufe",
    "",
    "Dieses mächtige Ritual reißt einen Spalt in den Schleier zwischen den Welten und eröffnet einen Weg zwischen ihnen. Dies ist ein sehr riskantes Unterfangen, denn du läufst Gefahr, auf der anderen Seite auf alle möglichen Dämonen und andere bösartige Kreaturen zu stoßen. Vielleicht kannst du sie für deine Zwecke benutzen, aber es ist genauso wahrscheinlich, dass sie wiederum dich zu benutzen versuchen. Oder dich auffressen. Der Zauber DÄMON BINDEN (siehe Blutmagie) ist hier sehr nützlich. Die Details obliegen der SL.\n\nEine andere Verwendung für diesen Zauber besteht darin, ein neues PORTAL auf der anderen Seite zu erschaffen, das dich an einen Ort deiner Wahl in den Verbotenen Landen führen kann."
  ),

  // Steingesang
  spell(
    "Staub aus der Tiefe",
    "Steingesang",
    1,
    "Nah",
    "Eine Runde",
    "Eine Handvoll Staub",
    "Der Zauber wirbelt eine dichte Wolke aus Steinstaub vom Boden auf, der die Zone, in der du dich befindest, bedeckt. Der Staub versperrt die Sicht durch die Zone und erlaubt es dir, aus dem Kampf zu fliehen, ohne auf BEWEGEN zu würfeln. Dieser Zauber kann nur auf dem Geländetyp GEBIRGE oder in einer HÖHLE verwendet werden."
  ),
  spell(
    "Betäuben",
    "Steingesang",
    1,
    "Kurz",
    "Sofortig",
    "Horn",
    "Deine Stimme ist so mächtig, dass Leute in deiner Umgebung von ihr betäubt werden. Dein Gesang richtet 1 Punkt Schaden auf Geschicklichkeit pro Machtstufe an. Du kannst den Schaden auf so viele Gegner verteilen, wie du willst. Die Gegner können versuchen, der Wirkung zu widerstehen, indem sie auf MENSCHENKENNTNIS würfeln – jedes x negiert einen Schadenspunkt. Keine Wirkung gegen Monster."
  ),
  spell(
    "Stimme des Berges",
    "Steingesang",
    1,
    "Unterschiedlich",
    "Tagesabschnitt",
    "Flöte",
    "Du kannst mit dem Berg sprechen und seinen Worten lauschen. Der Berg kann einfache Fragen darüber beantworten, was zuvor an diesem Ort geschehen ist. Ereignisse, die innerhalb des letzten Tages geschehen sind, erfordern Machtstufe 1, Ereignisse, die bis zu einem Jahr zurückliegen, erfordern Machtstufe 2 und noch ältere Ereignisse erfordern Machtstufe 3. Alternativ kannst du erfahren, was in diesem Augenblick in der Gegend geschieht (KURZE Reichweite benötigt Machtstufe 1, WEITE Reichweite Machtstufe 2, alles innerhalb des Hexfelds Machtstufe 3). Leider spricht der Berg sehr langsam, wodurch der Zauber als Ritual wirkt. Dieser Zauber kann nur auf dem Geländetyp GEBIRGE oder in einer HÖHLE verwendet werden."
  ),
  spell(
    "Steinschmied",
    "Steingesang",
    2,
    "Unterschiedlich",
    "Sofortig",
    "Leier",
    "Dein Gesang kann Stein nach deinem Willen formen. Dieser Zauber ermöglicht es dir, eine Mauer zu erschaffen, eine Brücke zu errichten oder eine Treppe aus dem Boden zu stampfen. Du kannst nur grobe Konstruktionen erschaffen. Machtstufe 1 erschafft eine Konstruktion in derselben Zone, in der du bist. Jede Machtstufe darüber erlaubt es dir, etwas zu errichten, das sich in eine weitere benachbarte Zone erstreckt. Machtstufe 4 ermöglicht es dir beispielsweise, eine Konstruktion zu erschaffen, die sich über vier Zonen erstreckt."
  ),
  spell(
    "Felsensturm",
    "Steingesang",
    2,
    "Kurz",
    "Sofortig",
    "Kieselsteine",
    "Dein Gesang kann das Gestein so schnell bewegen, dass du Steine und Felsen gegen einen Feind im Kampf schleudern kannst. Der Angriff richtet Schaden auf Stärke in Höhe der Machtstufe an. Rüstung schützt normal. Der Zauber kann nur dort verwendet werden, wo es lose Steine gibt, die du werfen kannst."
  ),
  spell(
    "Verwittern",
    "Steingesang",
    2,
    "Nah",
    "Sofortig",
    "Harfe",
    "Dein Gesang kann Stein verwittern, wodurch du Wände und Befestigungen innerhalb naher Reichweite zerstören kannst. Die Dicke der Barriere bestimmt die benötigte Machtstufe – jeder halbe Meter benötigt eine Machtstufe."
  ),
  spell(
    "Erdbeben",
    "Steingesang",
    3,
    "Kurz",
    "Sofortig",
    "Trommel",
    "Dein Gesang trägt solche Macht in sich, dass der Boden selbst bebt und aufreißt. Du kannst den Zauber verwenden, um eine Mauer oder Befestigungen zu zerstören oder einem Opfer Schaden zuzufügen. Der angerichtete Schaden an Stärke entspricht der Machtstufe. Du kannst den Schaden aufteilen. Alle Opfer werden zu Boden geworfen, wenn ihnen kein Wurf auf KRAFT gelingt."
  ),
  spell(
    "Eisenlied",
    "Steingesang",
    3,
    "Unterschiedlich",
    "Sofortig",
    "Hammer",
    "Deine Stimme beeinflusst nicht nur Gestein, sondern auch bearbeitete und unbearbeitete Metalle. Dieses Ritual ermöglicht es dir, Waffen und andere Gegenstände aus Metall zu erschaffen, aber auch zum Beispiel, Gitterstangen zu verbiegen und Ketten zu öffnen.\n\nDu kannst alle Metallwaffen aus der Waffentabelle erschaffen, mit einem Ausrüstungsbonus in Höhe der Machtstufe, maximal bis +3. Die restlichen Werte der Waffen entsprechen der Waffentabelle.\n\nZur Verwendung von EISENLIED musst du Zugriff auf das gleiche Rohmaterial haben, das benötigt wird, um einen Gegenstand mittels Handwerk herzustellen."
  ),
  spell(
    "Golem beschwören",
    "Steingesang",
    3,
    "Nah",
    "Tagesabschnitt",
    "Steinstatuette",
    "Dein Gesang kann Dienerkreaturen aus dem Felsen selbst erschaffen. Dieser Golem gehorcht deinen Befehlen für den laufenden Tagesabschnitt, dann wird er zu einer leblosen Statue. Der Golem kann nur simple Aufgaben erfüllen und muss in deiner Sichtweite bleiben.\n\nDie Werte des Golems hängen von der Machtstufe ab. Machtstufe 1 erschafft eine kleine Kreatur mit Stärke 2, Geschicklichkeit 1 und einer Steinhaut mit einem Rüstungsschutz von 3. Jede weitere Machtstufe erhöht sowohl Stärke wie Rüstungsschutz um 1.\n\nDu kannst die Machtstufe auch verwenden, um mehrere Golems auf einmal zu erschaffen – jede zusätzliche Machtstufe erschafft einen weiteren Golem. Beispiel: Machtstufe 4 ermöglicht es dir, drei Golems mit einer Stärke von 3 und einem Rüstungsschutz von 4 zu erschaffen.\n\nDieser Zauber kann nur auf dem Geländetyp GEBIRGE oder in einer HÖHLE verwendet werden."
  ),

  // Blutmagie
  spell(
    "Feuerwandler",
    "Blutmagie",
    1,
    "Persönlich",
    "Tagesabschnitt",
    "Blutstropfen",
    "Du kannst dich vollständig gegen Hitze und Kälte schützen. Du erleidest keinen Schaden durch Feuer."
  ),
  spell(
    "Aufstacheln",
    "Blutmagie",
    1,
    "Kurz",
    "Ein Zug (15 Minuten)",
    "Kelch Wein",
    "Mit diesem Zauber wühlst du das Blut deines Opfers auf und entfachst starke Gefühle wie etwa Wollust, Furcht oder Zorn. Das Opfer muss sich auf irgendeine Weise diesen Gefühlen hingeben – wie genau, ist abhängig von der Person und der Situation. Die SL entscheidet die Einzelheiten. Der Zauber hat im Kampf keine Wirkung und kann nicht gegen Monster verwendet werden."
  ),
  spell(
    "Dämon binden",
    "Blutmagie",
    2,
    "Kurz",
    "Tagesabschnitt",
    "Pentagramm",
    "Dieser Zauber ermöglicht es dir, dämonische Kreaturen aus anderen Welten deinem Willen zu unterwerfen. Der Dämon kann dem Zauber mit einem erfolgreichen MENSCHENKENNTNIS-Wurf (Malus in Höhe der Machtstufe) widerstehen. Vergiss nie, dass Dämonen selten gut darauf reagieren, wenn Zauberer versuchen, sie zu binden. Sei also auf Konsequenzen gefasst."
  ),
  spell(
    "Blutband",
    "Blutmagie",
    2,
    "Armeslänge",
    "Sofortig",
    "Dein eigenes Blut oder das deines Ziels",
    "Du kannst Blut und die ihm innewohnende Energie von dir auf ein anderes Wesen vom gleichen Volk übertragen und umgekehrt. Du kannst eine Anzahl Attributspunkte (beliebiges Attribut) in Höhe der Machtstufe zu oder von dem Ziel übertragen. Der Startwert des Attributs darf dabei nicht übertroffen werden. Attributspunkte, die auf diese Weise verloren werden, können normal wiedergewonnen werden. Ein unfreiwilliges Opfer kann einen MENSCHENKENNTNIS-Wurf mit einem Malus in Höhe der Machtstufe würfeln, um dem Zauber zu widerstehen. Der Zauber kann verwendet werden, um eine Gebrochene Person wieder auf die Beine zu bringen, hat aber keine Auswirkung auf kritische Verletzungen."
  ),
  spell(
    "Entflammen",
    "Blutmagie",
    2,
    "Nah",
    "Sofortig",
    "Fackel oder offenes Feuer",
    "Du kannst das Blut deines Opfers so stark erhitzen, dass er oder sie wortwörtlich in Flammen aufgeht. Der Zauber fügt Schaden auf Stärke in Höhe der Machtstufe zu und fügt jede Runde 1 weiteren Punkt Schaden zu, bis das Opfer das Feuer mit einem erfolgreichen BEWEGEN-Wurf (langsame Aktion) löscht. Rüstung schützt nicht gegen diesen Zauber."
  ),
  spell(
    "Blutfluch",
    "Blutmagie",
    3,
    "Unbegrenzt",
    "Tagesabschnitt pro Machtstufe",
    "Haar oder Körperteil des Opfers",
    "Du legst einen Fluch auf dein Opfer, wobei nur lebende Humanoide in Frage kommen. Du musst den Namen deines Opfers kennen und zumindest grob wissen, wo es sich aufhält. Das Opfer erleidet Schaden auf ein Attribut deiner Wahl. Die Höhe des Schadens entspricht der Machtstufe. Das Opfer erleidet 1 Punkt Schaden pro Tagesabschnitt, bis die volle Wirkung eingetreten ist."
  ),
  spell(
    "Kraft des Blutes",
    "Blutmagie",
    3,
    "Persönlich",
    "Eine Runde",
    "Lebendes Opfer",
    "Der Zauber konzentriert die Energie im Blut des Zauberers. Du erhältst eine Anzahl an Willenskraftpunkten in Höhe der doppelten Machtstufe. Die Wirkung ist jedoch temporär. Deine neu gewonnenen Willenskraftpunkte müssen in der nächsten Runde verwendet werden, andernfalls verfallen sie. Falls du ein lebendes Blutopfer als Komponente für den Zauber benutzt, muss es geopfert werden, bevor du den Zauber wirkst. Ein kleines Tier reicht aus."
  ),
  spell(
    "Seele binden",
    "Blutmagie",
    3,
    "Armeslänge",
    "Unterschiedlich",
    "Opfermesser",
    "Mit diesem Ritual kannst du die Seele dem Blut eines Opfers entreißen und sie in ein Gefäß sperren (zum Beispiel ein Spiegel, ein Juwel oder eine Waffe). Dein Opfer muss einen MENSCHENKENNTNIS-Wurf mit einem Malus in Höhe der Machtstufe ablegen. Falls der Wurf misslingt, ist das Opfer für einen Tagesabschnitt an das Gefäß gebunden. Die Wirkung einen ganzen Tag anhalten zu lassen, erfordert Machtstufe 2 oder höher. Falls du willst, dass das Opfer auf ewig an das Gefäß gebunden bleibt (oder bis zu einem Zeitpunkt deiner Wahl), benötigst du Machtstufe 3. Du kannst eine Bedingung festlegen, die erfüllt werden muss, um die Seele zu befreien. Die Seele kann durch MAGIE BANNEN befreit werden. Während die Seele gebunden ist, ist der Körper bewusstlos und kann mit einem Todesstoß getötet oder von einem anderen rastlosen Geist besessen werden."
  ),

  // Todesmagie
  spell(
    "Verderben",
    "Todesmagie",
    1,
    "Nah",
    "Sofortig",
    "Verdorbenes Essen",
    "Du kannst Tod und Fäulnis in Nahrung eindringen lassen. Du kannst eine Einheit Nahrung pro Machtstufe verderben, sodass sie nicht mehr genießbar ist. Die Nahrung wird zu einem Gift mit einer Wirksamkeit in Höhe der dreifachen Machtstufe."
  ),
  spell(
    "Grabeskälte",
    "Todesmagie",
    1,
    "Armeslänge",
    "Eine Runde pro Machtstufe",
    "Ein Stück Kristall",
    "Du lässt die unerbittliche Kälte des Todes in dein Opfer eindringen. Das Opfer wird unterkühlt, wodurch es sofort je 1 Punkt Schaden auf Stärke und Verstand erleidet. Das Opfer erleidet jede Runde 1 weiteren Punkt Schaden auf diese Attribute, bis der Gesamtschaden (auf jedes Attribut) die Höhe der Machtstufe beträgt. Der Zauber hat keine Wirkung gegen Monster."
  ),
  spell(
    "Verseuchen",
    "Todesmagie",
    1,
    "Armeslänge",
    "Sofortig",
    "Krankes Tier",
    "Du kannst furchtbare Krankheiten erschaffen, um deine Feinde zu quälen. Dein Opfer – nur lebende Humanoide kommen in Frage – steckt sich mit einer Krankheit mit einer Ansteckungsgefahr in Höhe der dreifachen Machtstufe an. Beschreibe ruhig detailliert die Auswirkungen der Krankheit."
  ),
  spell(
    "Aura des Grauens",
    "Todesmagie",
    1,
    "Kurz",
    "Sofortig",
    "Kapuze",
    "Dein düsteres Aussehen flößt deinem Feind Unsicherheit und Zweifel ein. Er oder sie erleidet Schaden auf Empathie in Höhe der Machtstufe. Dieser Zauber kann nur gegen lebende Humanoide verwendet werden."
  ),
  spell(
    "Hand des Unheils",
    "Todesmagie",
    2,
    "Nah",
    "Sofortig",
    "Abgetrennte Hand",
    "Du greifst mit deiner Magie in die Brust deines Feindes und presst das Leben aus seinem Herzen. Der Zauber richtet Schaden auf Stärke in Höhe der Machtstufe an. Falls du einen zusätzlichen Willenskraftpunkt ausgibst (dieser zählt nicht zur Machtstufe hinzu), kannst du die Reichweite auf kurz erhöhen. Dieser Zauber kann nur gegen lebende Humanoide verwendet werden."
  ),
  spell(
    "Tote auferstehen lassen",
    "Todesmagie",
    2,
    "Nah",
    "Tagesabschnitt",
    "Gegenstand aus dem Besitz des Toten",
    "Die Hauptaufgabe der Todesmagie ist das Erwecken der Toten. In seiner einfachsten Form wird dieses Ritual verwendet, um einen toten Humanoiden oder ein totes Tier wiederzubeleben, wodurch das Ziel zu einem Untoten mit Rang 1 wird.\n\nFür jede Machtstufe über 1 kannst du einen weiteren Untoten erwecken oder den Rang aller durch den Zauber erhobenen Untoten um 1 erhöhen. Ein Ritual mit Machtstufe 2 kann zwei Untote mit Rang 1 erheben, Machtstufe 3 kann zwei Untote mit Rang 2 erheben, und so weiter.\n\nEin Untoter mit Rang 1 hat so gut wie keine Intelligenz, gehorcht aber einfachen Befehlen und kann Waffen und einfache Werkzeuge benutzen. Der Untote verfügt über dieselbe Stärke, die er zu Lebzeiten hatte, seine Geschicklichkeit ist um 1 gesenkt (nicht unter 1) und er besitzt weder Verstand noch Empathie. Fertigkeiten, die auf Stärke und Geschicklichkeit basieren, bleiben erhalten.\n\nEin Untoter mit Rang 2 kann auf eine der folgenden Weisen verbessert werden:\n- STÄRKER. Die Stärke wird um 1 erhöht. Diese Wirkung kann bei Untoten von höherem Rang mehrfach gewählt werden.\n- KLÜGER. Der Untote erhält einen Teil seiner verlorenen geistigen Fähigkeiten zurück, in Form seines Verstands und seiner Empathie sowie aller Fertigkeiten, die auf diesen Attributen basieren. Alle Werte sind um 1 gesenkt (nicht unter 1). Der Untote kann Fragen über sein Leben (vor und nach seinem Tod) beantworten, doch er hat oft ein unklares Zeitverständnis und kann sehr vergesslich sein. Er gehorcht seinem Herren und kann etwas kompliziertere Aufgaben erledigen.\n- BESTÄNDIG. Die Dauer des Zaubers ist verdoppelt. Diese Wirkung kann für Untote von höherem Rang mehrfach gewählt werden.\nEin Untoter mit Rang 3 erhält zwei der obigen Wirkungen. Ein Untoter mit Rang 4 erhält drei Wirkungen, einer mit Rang 5 erhält vier Wirkungen und so weiter. Beachte, dass die Wirkungen STÄRKER und BESTÄNDIG mehrfach gewählt werden können.\n\nTOTE AUFERSTEHEN LASSEN kann auch verwendet werden, um Kontrolle über die „rastlosen Toten“ zu erlangen: Wesen, die gestorben sind, aber immer noch umherwandeln, ohne sich ihres Todes bewusst zu sein."
  ),
  spell(
    "Mit den Toten sprechen",
    "Todesmagie",
    2,
    "Nah",
    "Ein Zug (15 Minuten)",
    "Körperteil einer toten Person",
    "Du kannst mit den Toten reden. Du musst innerhalb NAHER Reichweite zu dem Ort sein, an dem das Opfer gestorben ist oder begraben liegt, und du musst den Namen des Opfers kennen. Du kannst mit den Toten einige Minuten lang sprechen und ein paar einfache Fragen stellen. Die SL entscheidet, was die Toten beantworten und was nicht – sie sind nicht immer kooperativ!\n\nFalls die Überreste des Opfers halbwegs intakt sind, kannst du direkt mit der Leiche sprechen, ansonsten hörst du die Toten als körperlose Stimme in deinem Kopf. Dieser Zauber kann nicht auf Untote angewendet werden."
  ),
  spell(
    "Leben stehlen",
    "Todesmagie",
    3,
    "Nah",
    "Sofortig",
    "Ein lebendes Tier",
    "Du kannst lebenden Pflanzen und Tieren in deiner Nähe das Leben aussaugen. Du erhältst eine Anzahl an Willenskraftpunkten in Höhe der doppelten Machtstufe. Das Ritual kann nur in einer Gegend mit Vegetation ausgeführt werden, kann also nicht in Innenräumen oder auf einem felsigen Berghang verwendet werden. Wenn du das Ritual ausführst, sterben alle Tiere und Pflanzen in naher Reichweite, also in derselben Zone wie du. Dies gilt auch für Menschen und andere Völker."
  ),
  spell(
    "Seelenqual",
    "Todesmagie",
    3,
    "Kurz",
    "Sofortig",
    "Schädel",
    "Du kannst deinem Opfer grausame, unerträgliche Furcht einflößen, sodass sein Geist von Bildern des eigenen Alterns und Sterbens überflutet wird. Das Opfer erleidet Schaden auf Verstand und Empathie, jeweils in Höhe der Machtstufe. Dieser Zauber wirkt nur gegen lebende Humanoide."
  ),
  spell(
    "Last der Jahre",
    "Todesmagie",
    3,
    "Armeslänge",
    "Sofortig",
    "Skalp mit weißem Haar",
    "Du kannst den Alterungsprozess eines lebenden Wesens beschleunigen. Das Opfer altert sofort um 10 Jahre pro Machtstufe. Falls das Opfer hierdurch die Alterskategorie wechselt, verliert es permanent einen Punkt in einem Attribut seiner Wahl. Falls das Opfer mehr als doppelt so alt wie das maximale Alter für einen Erwachsenen wird (zum Beispiel 100 Jahre für einen Menschen), schwindet es dahin und stirbt. Der Zauber hat keine Wirkung gegen Elfen oder Monster."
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
