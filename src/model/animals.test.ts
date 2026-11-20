import { describe, expect, it } from "vitest";
import { formatAnimalSkills, parseAnimalSkills } from "./animals";

describe("Tier-Fertigkeiten", () => {
  it("zerlegt die Quelle in Zeilen und setzt sie wieder zusammen", () => {
    const text = "Bewegen 2, Nahkampf 3, Auskundschaften 3";
    const rows = parseAnimalSkills(text);
    expect(rows).toEqual([
      { name: "Bewegen", value: 2 },
      { name: "Nahkampf", value: 3 },
      { name: "Auskundschaften", value: 3 }
    ]);
    expect(formatAnimalSkills(rows)).toBe(text);
  });

  it("liefert für leere Eingaben keine Zeilen", () => {
    expect(parseAnimalSkills("")).toEqual([]);
  });
});
