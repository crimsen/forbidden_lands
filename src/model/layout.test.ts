import { describe, expect, it } from "vitest";
import {
  defaultLayout,
  GRID_COLUMNS,
  MAX_SPAN,
  MIN_SPAN,
  normalizeLayout,
  PANELS
} from "./layout";

describe("Layout", () => {
  it("enthält jedes Panel in der Standardreihenfolge", () => {
    const layout = defaultLayout();
    expect(layout).toHaveLength(PANELS.length);
    expect(layout.map(entry => entry.id)).toEqual(
      PANELS.map(panel => panel.id)
    );
    for (const entry of layout) {
      expect(entry.span).toBeGreaterThanOrEqual(MIN_SPAN);
      expect(entry.span).toBeLessThanOrEqual(GRID_COLUMNS);
    }
  });

  it("behält die gespeicherte Reihenfolge", () => {
    const layout = normalizeLayout([
      { id: "notes", span: 12 },
      { id: "attributes", span: 6 }
    ]);

    expect(layout[0]).toEqual({ id: "notes", span: 12 });
    expect(layout[1]).toEqual({ id: "attributes", span: 6 });
  });

  it("ergänzt fehlende Panels mit Standardbreite", () => {
    const layout = normalizeLayout([{ id: "notes", span: 6 }]);
    const ids = layout.map(entry => entry.id);

    expect(ids).toHaveLength(PANELS.length);
    expect(ids).toContain("attributes");
    expect(layout).toContainEqual({ id: "attributes", span: 4 });
  });

  it("wirft unbekannte IDs und Doppelte weg", () => {
    const layout = normalizeLayout([
      { id: "gibtsnicht", span: 4 },
      { id: "notes", span: 6 },
      { id: "notes", span: 12 }
    ]);

    expect(layout.some(entry => entry.id === "gibtsnicht")).toBe(false);
    expect(layout.filter(entry => entry.id === "notes")).toEqual([
      { id: "notes", span: 6 }
    ]);
  });

  it("klemmt Breiten auf den erlaubten Bereich", () => {
    const layout = normalizeLayout([
      { id: "notes", span: 99 },
      { id: "skills", span: 1 },
      { id: "weapons", span: Number.NaN }
    ]);

    expect(layout.find(entry => entry.id === "notes")?.span).toBe(MAX_SPAN);
    expect(layout.find(entry => entry.id === "skills")?.span).toBe(MIN_SPAN);
    expect(layout.find(entry => entry.id === "weapons")?.span).toBe(12);
  });

  it("kommt mit kaputten Eingaben zurecht", () => {
    expect(normalizeLayout(null)).toEqual(defaultLayout());
    expect(normalizeLayout("Quatsch")).toEqual(defaultLayout());
    expect(normalizeLayout([null, 42, {}])).toEqual(defaultLayout());
  });
});
