import { describe, expect, it } from "vitest";
import { ANIMALS } from "./animals";
import { ARMOR_ITEMS } from "./armor";
import { ITEMS } from "./items";
import { ATTRIBUTES } from "./index";
import { WEAPONS } from "./weapons";
import {
  AGE_STEPS,
  ageOptionsFor,
  ALWAYS_GRANTED_ITEMS,
  attributeCap,
  attributeViolations,
  isPurchasable,
  KIN_AGE_RANGES,
  KIN_ATTRIBUTES,
  parsePriceCopper,
  PROFESSIONS,
  PROFESSION_START_GEAR,
  professionSkills,
  skillCap,
  skillViolations,
  startingReputation,
  STEP_RULES,
  talentViolations,
  WIZARD_STEPS
} from "./creation";

describe("Erschaffungsdaten", () => {
  it("kennt Hauptattribut und Altersgrenzen für jedes Volk", () => {
    for (const kin of Object.keys(KIN_ATTRIBUTES)) {
      expect(KIN_ATTRIBUTES[kin]).toBeTruthy();
      expect(KIN_AGE_RANGES[kin]).toBeDefined();
      expect(ATTRIBUTES).toContain(KIN_ATTRIBUTES[kin]);
    }
  });

  it("kennt acht Berufe mit je fünf gültigen Fertigkeiten", () => {
    expect(PROFESSIONS).toHaveLength(8);
    for (const profession of PROFESSIONS) {
      expect(profession.skills).toHaveLength(5);
      expect(ATTRIBUTES).toContain(profession.attribute);
    }
    expect(professionSkills("Kämpfer")).toHaveLength(5);
    expect(professionSkills("GibtEsNicht")).toEqual([]);
  });

  it("setzt Punkte und Startreputation je Alter", () => {
    expect(AGE_STEPS.Jung.attributePoints).toBe(15);
    expect(AGE_STEPS.Erwachsen.attributePoints).toBe(14);
    expect(AGE_STEPS.Alt.attributePoints).toBe(13);
    expect(startingReputation("Jung")).toBe(0);
    expect(startingReputation("Erwachsen")).toBe(1);
    expect(startingReputation("Alt")).toBe(2);
  });

  it("lässt Elfen nur erwachsen zu", () => {
    expect(ageOptionsFor("Elfen")).toEqual(["Erwachsen"]);
    expect(ageOptionsFor("Menschen")).toHaveLength(3);
  });

  it("gibt jedem Handelsgegenstand einen Preis und jeder Rüstung eine Verbreitung", () => {
    // Rohstoffe nennen in der Quelle keine Verbreitung.
    for (const item of ITEMS) expect(item.price).toBeTruthy();
    for (const item of ARMOR_ITEMS) expect(item.rarity).toBeTruthy();
  });

  it("hat für jeden Schritt Regeln hinterlegt", () => {
    for (const step of WIZARD_STEPS) {
      expect(STEP_RULES[step].length).toBeGreaterThan(0);
    }
  });

  it("ist für jeden Beruf hinterlegt", () => {
    for (const profession of PROFESSIONS) {
      const gear = PROFESSION_START_GEAR[profession.name];
      expect(gear).toBeDefined();
      expect(gear?.requirements.length).toBeGreaterThan(0);
      expect(gear?.supplies.some(supply => supply.name === "Nahrung")).toBe(
        true
      );
      expect(gear?.supplies.some(supply => supply.name === "Wasser")).toBe(
        true
      );
    }
  });

  it("verweist in der Startausrüstung nur auf vorhandene Katalogeinträge", () => {
    const catalog: Record<string, string[]> = {
      weapon: WEAPONS.map(weapon => weapon.name),
      armor: ARMOR_ITEMS.map(armor => armor.name),
      item: ITEMS.map(item => item.name),
      mount: ANIMALS.map(animal => animal.name)
    };

    for (const gear of Object.values(PROFESSION_START_GEAR)) {
      for (const requirement of gear.requirements) {
        for (const option of requirement.options ?? []) {
          expect(catalog[requirement.kind]).toContain(option);
        }
      }
    }
    for (const name of ALWAYS_GRANTED_ITEMS) {
      expect(catalog.item).toContain(name);
    }
  });

  it("rechnet Rohpreise in Kupfer um", () => {
    expect(parsePriceCopper("12 Kupfer")).toBe(12);
    expect(parsePriceCopper("2 Silber")).toBe(20);
    expect(parsePriceCopper("1 Gold")).toBe(100);
    expect(parsePriceCopper("")).toBe(0);
    expect(parsePriceCopper("Quatsch")).toBe(0);
  });

  it("schließt Seltenes nur bei aktivem Filter aus", () => {
    expect(isPurchasable("Selten", false)).toBe(false);
    expect(isPurchasable("Selten", true)).toBe(true);
    expect(isPurchasable("Häufig", false)).toBe(true);
    expect(isPurchasable(undefined, false)).toBe(true);
  });
});

describe("Attributgrenzen", () => {
  it("erlaubt 6, wenn Volk und Beruf dasselbe Hauptattribut haben", () => {
    expect(attributeCap("Zwerge", "Kämpfer", "Stärke")).toBe(6);
    expect(attributeCap("Elfen", "Jäger", "Geschicklichkeit")).toBe(6);
  });

  it("erlaubt 5 nur für das Hauptattribut von Volk oder Beruf", () => {
    expect(attributeCap("Zwerge", "Zauberer", "Stärke")).toBe(5);
    expect(attributeCap("Zwerge", "Zauberer", "Verstand")).toBe(5);
    expect(attributeCap("Zwerge", "Zauberer", "Empathie")).toBe(4);
  });

  it("meldet nichts bei einer regelkonformen Verteilung", () => {
    const values = { Stärke: 5, Geschicklichkeit: 4, Verstand: 3, Empathie: 2 };

    expect(
      attributeViolations("Zwerge", "Kämpfer", "Erwachsen", values)
    ).toEqual([]);
  });

  it("meldet Grenzverstöße und eine falsche Punktzahl", () => {
    const values = { Stärke: 7, Geschicklichkeit: 1, Verstand: 2, Empathie: 2 };

    const violations = attributeViolations(
      "Zwerge",
      "Kämpfer",
      "Erwachsen",
      values
    );

    expect(violations).toHaveLength(3);
    expect(violations.some(text => text.startsWith("Stärke: 7"))).toBe(true);
    expect(
      violations.some(text => text.startsWith("Geschicklichkeit: 1"))
    ).toBe(true);
    expect(violations.some(text => text.includes("12 von 14"))).toBe(true);
  });
});

describe("Fertigkeitsgrenzen", () => {
  it("erlaubt Berufsfertigkeiten bis 3, alle anderen bis 1", () => {
    expect(skillCap("Kämpfer", "Kraft")).toBe(3);
    expect(skillCap("Kämpfer", "Heimlichkeit")).toBe(1);
  });

  it("meldet zu hohe Fertigkeiten und eine falsche Punktzahl", () => {
    const violations = skillViolations("Kämpfer", "Erwachsen", {
      Kraft: 4,
      Heimlichkeit: 2
    });

    expect(violations.some(text => text.startsWith("Kraft: 4"))).toBe(true);
    expect(violations.some(text => text.startsWith("Heimlichkeit: 2"))).toBe(
      true
    );
    expect(violations.some(text => text.includes("6 von 10"))).toBe(true);
  });
});

describe("Talentgrenzen", () => {
  it("verlangt ein Berufstalent", () => {
    expect(talentViolations("Erwachsen", 0, [])).toContain(
      "Kein Berufstalent gewählt."
    );
  });

  it("prüft die verbrauchten allgemeinen Talentpunkte", () => {
    expect(talentViolations("Erwachsen", 1, [])).toContain(
      "0 von 2 allgemeinen Talentpunkten — 2 übrig."
    );
    expect(
      talentViolations("Erwachsen", 1, [
        { name: "Axtkämpfer", level: 2 },
        { name: "Bogner", level: 1 }
      ])
    ).toContain("3 von 2 allgemeinen Talentpunkten — 1 zu viel.");
  });

  it("rechnet eine Berufstalent-Stufe 2 auf die allgemeinen Punkte an", () => {
    expect(talentViolations("Erwachsen", 2, [])).toContain(
      "1 von 2 allgemeinen Talentpunkten — 1 übrig."
    );
    expect(
      talentViolations("Erwachsen", 2, [{ name: "Bogner", level: 2 }])
    ).toContain("3 von 2 allgemeinen Talentpunkten — 1 zu viel.");
  });

  it("erlaubt höchstens Startstufe 2", () => {
    expect(
      talentViolations("Alt", 1, [{ name: "Axtkämpfer", level: 3 }])
    ).toContain("Axtkämpfer: Stufe 3 — höchstens 2.");
  });
});
