import { describe, expect, it } from "vitest";
import { seedRuleset } from "./ruleset";

describe("seedRuleset", () => {
  it("liefert alle Stammdaten nicht-leer", () => {
    const ruleset = seedRuleset();
    expect(ruleset.weapons.length).toBeGreaterThan(0);
    expect(ruleset.armor.length).toBeGreaterThan(0);
    expect(ruleset.items.length).toBeGreaterThan(0);
    expect(ruleset.animals.length).toBeGreaterThan(0);
    expect(ruleset.talents.length).toBeGreaterThan(0);
    expect(ruleset.spells.length).toBeGreaterThan(0);
    expect(ruleset.states.length).toBeGreaterThan(0);
    expect(ruleset.skills.length).toBeGreaterThan(0);
    expect(ruleset.attributes).toContain("Stärke");
    expect(ruleset.consumables).toContain("Nahrung");
    expect(ruleset.kinOptions).toContain("Menschen");
    expect(ruleset.professionOptions).toContain("Kämpfer");
  });

  it("trägt eine Seed-Version, damit Katalogänderungen erkannt werden", () => {
    expect(seedRuleset().seedVersion).toBeGreaterThan(0);
  });

  it("Fertigkeitsvorlagen tragen Name und Attribut, aber keinen Wert", () => {
    for (const skill of seedRuleset().skills) {
      expect(skill.name).toBeTruthy();
      expect(skill.attribute).toBeTruthy();
      expect("value" in skill).toBe(false);
    }
  });

  it("liefert jedes Mal frische Arrays", () => {
    const before = seedRuleset().weapons.length;
    seedRuleset().weapons.pop();
    expect(seedRuleset().weapons.length).toBe(before);
  });
});
