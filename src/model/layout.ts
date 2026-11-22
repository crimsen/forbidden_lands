/** Ein Panel des Charakterbogens. */
export interface PanelDefinition {
  id: string;
  title: string;
  defaultSpan: number;
}

/** Alle Panels in ihrer Standardreihenfolge. */
export const PANELS: PanelDefinition[] = [
  { id: "attributes", title: "Attribute", defaultSpan: 4 },
  { id: "picture", title: "Bild", defaultSpan: 3 },
  { id: "appearance", title: "Beschreibung", defaultSpan: 5 },
  { id: "states", title: "Zustände", defaultSpan: 6 },
  { id: "criticalInjury", title: "Kritische Verletzung", defaultSpan: 6 },
  { id: "skills", title: "Fertigkeiten", defaultSpan: 6 },
  { id: "talents", title: "Talente", defaultSpan: 6 },
  { id: "load", title: "Traglast", defaultSpan: 6 },
  { id: "consumables", title: "Verbrauchsgüter", defaultSpan: 6 },
  { id: "weapons", title: "Waffen", defaultSpan: 12 },
  { id: "armor", title: "Rüstung", defaultSpan: 12 },
  { id: "items", title: "Ausrüstung", defaultSpan: 12 },
  { id: "mounts", title: "Reittiere", defaultSpan: 12 },
  { id: "spells", title: "Zauber", defaultSpan: 12 },
  { id: "background", title: "Hintergrund", defaultSpan: 12 },
  { id: "notes", title: "Notizen", defaultSpan: 12 }
];

export const GRID_COLUMNS = 12;
export const MIN_SPAN = 2;
export const MAX_SPAN = GRID_COLUMNS;

/** Schlüssel in der `settings`-Tabelle. */
export const LAYOUT_SETTING_KEY = "layout";

/** Ein Panel in der gespeicherten Reihenfolge mit seiner Breite (Spalten). */
export interface LayoutEntry {
  id: string;
  span: number;
}

export type PanelLayout = LayoutEntry[];

export const defaultLayout = (): PanelLayout =>
  PANELS.map(panel => ({ id: panel.id, span: panel.defaultSpan }));

export const findPanel = (id: string): PanelDefinition | undefined =>
  PANELS.find(panel => panel.id === id);

const clampSpan = (value: unknown, fallback: number): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(MAX_SPAN, Math.max(MIN_SPAN, Math.round(value)));
};

/**
 * Bringt ein gespeichertes Layout in Form: unbekannte IDs und Doppelte fallen
 * weg, fehlende Panels werden mit ihrer Standardbreite ergänzt.
 */
export const normalizeLayout = (layout: unknown): PanelLayout => {
  const seen = new Set<string>();
  const entries: PanelLayout = [];

  if (Array.isArray(layout)) {
    for (const raw of layout) {
      if (!raw || typeof raw !== "object") continue;
      const id = (raw as { id?: unknown }).id;
      if (typeof id !== "string" || seen.has(id)) continue;

      const panel = findPanel(id);
      if (!panel) continue;

      seen.add(id);
      entries.push({
        id,
        span: clampSpan((raw as { span?: unknown }).span, panel.defaultSpan)
      });
    }
  }

  for (const panel of PANELS) {
    if (!seen.has(panel.id)) {
      entries.push({ id: panel.id, span: panel.defaultSpan });
    }
  }

  return entries;
};
