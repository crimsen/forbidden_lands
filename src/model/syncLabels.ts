/**
 * Übersetzt einen Zustandspfad aus dem Cloud-Vergleich in eine lesbare deutsche
 * Bezeichnung, wie sie in der Oberfläche steht (z. B. `attributes.Stärke.value`
 * → „Attribute · Stärke · Wert“). Listen-Indizes werden über den Zustand zu
 * Namen aufgelöst (`characterGear.weapons.0.data.name` → „Ausrüstung · Waffen ·
 * Schwert · Name“).
 */

/** Feldnamen, wie sie auf dem Bogen stehen. */
const FIELD_LABELS: Record<string, string> = {
  attributes: "Attribute",
  appearance: "Aussehen",
  face: "Gesicht",
  body: "Körper",
  clothing: "Kleidung",
  pride: "Stolz",
  darkSecret: "Dunkles Geheimnis",
  skills: "Fertigkeiten",
  xp: "Erfahrungspunkte",
  advancedMode: "Erweiterter Modus",
  talents: "Talente",
  level: "Stufe",
  characterGear: "Ausrüstung",
  weapons: "Waffen",
  armor: "Rüstung",
  consumables: "Verbrauchsgüter",
  items: "Gegenstände",
  mounts: "Reittiere",
  animalName: "Tier",
  strength: "Stärke",
  agility: "Geschicklichkeit",
  movement: "Bewegung",
  attack: "Angriff",
  damage: "Schaden",
  dead: "Tot",
  gear: "Ausrüstung",
  willpower: "Willenskraft",
  reputation: "Ruf",
  naturalArmor: "Natürliche Rüstung",
  spellbook: "Zauberbuch",
  notes: "Notizen",
  money: "Geld",
  gold: "Gold",
  silver: "Silber",
  copper: "Kupfer",
  criticalInjury: "Kritische Verletzung",
  activeStates: "Zustände",
  value: "Wert",
  health: "Schaden",
  equipped: "Ausgerüstet",
  name: "Name",
  profession: "Beruf",
  kin: "Volk",
  id: "ID"
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isIndex = (segment: string) => /^\d+$/.test(segment);

/** Name eines Listeneintrags (Zeichenkette, Ausrüstung: `data.name`, sonst `name`). */
const elementName = (value: unknown): string | null => {
  if (typeof value === "string" && value) return value;
  if (!isRecord(value)) return null;
  const data = value.data;
  const candidates = [
    isRecord(data) ? data.name : undefined,
    value.name,
    value.animalName,
    value.id
  ];
  for (const candidate of candidates)
    if (typeof candidate === "string" && candidate) return candidate;
  return null;
};

const valueAt = (value: unknown, key: string): unknown =>
  isRecord(value) ? value[key] : undefined;

/** Lesbare Bezeichnung für einen Pfad; unbekanntes bleibt roh. */
export const labelForPath = (state: unknown, path: string): string => {
  const parts: string[] = [];
  let current: unknown = state;

  for (const segment of path.split(".").filter(Boolean)) {
    if (isIndex(segment)) {
      const element = Array.isArray(current)
        ? current[Number(segment)]
        : undefined;
      parts.push(elementName(element) ?? `${Number(segment) + 1}`);
      current = element;
      continue;
    }
    // `data` ist nur Hülle der Ausrüstung — im Label überspringen.
    if (segment !== "data") parts.push(FIELD_LABELS[segment] ?? segment);
    current = valueAt(current, segment);
  }

  return parts.length ? parts.join(" · ") : path;
};
