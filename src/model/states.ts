/** Ein Zustand (Hungrig, Durstig, …) als Stammdatum des Regelwerks. */
export interface StateDefinition {
  id: string;
  name: string;
  /** mdi-v7-Iconname, groß auf dem Bogen dargestellt. */
  icon: string;
  /** Kurzregel für unter das Icon. */
  rule: string;
}

export const STATES: StateDefinition[] = [
  {
    id: "hungrig",
    name: "Hungrig",
    icon: "mdi-food-off",
    rule: "Keine Stärke-Regeneration (außer Magie); 1 Stärke Schaden pro Woche. Endet mit einer Ration."
  },
  {
    id: "durstig",
    name: "Durstig",
    icon: "mdi-water-off",
    rule: "Keine Regeneration (außer Magie); 1 Stärke + 1 Geschicklichkeit Schaden pro Tag. Endet mit Wasser."
  },
  {
    id: "muede",
    name: "Müde",
    icon: "mdi-sleep",
    rule: "Kein Verstand zurück (außer Magie); 1 Verstand Schaden pro Tag. Endet nach einem Tagesabschnitt Schlaf."
  },
  {
    id: "unterkuehlt",
    name: "Unterkühlt",
    icon: "mdi-snowflake",
    rule: "Bei Kälte regelmäßig Ausdauer-Probe; bei Misserfolg 1 Stärke Schaden, keine Stärke-/Verstand-Regeneration."
  }
];

export const findState = (
  states: StateDefinition[],
  id: string
): StateDefinition | undefined => states.find(state => state.id === id);
