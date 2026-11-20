import { describe, expect, it } from "vitest";
import type { DiceGroup } from "./bridge";
import {
  applyAttributeDamage,
  attributeFailures,
  countSuccesses,
  rollNotation
} from "./roll";

const group = (description: string, ...values: number[]): DiceGroup => ({
  description,
  dice: values.map(value => ({ value })),
  total: values.reduce((sum, value) => sum + value, 0)
});

describe("rollNotation", () => {
  it("builds attribute, skill and weapon groups", () => {
    expect(
      rollNotation({
        attributeDice: 3,
        attribute: "Stärke",
        skillDice: 2,
        skill: "Nahkampf",
        weaponDice: 1
      })
    ).toBe("3d6{A}#Stärke + 2d6{F}#Nahkampf + 1d6{W}#Waffe");
  });

  it("skips empty groups", () => {
    expect(
      rollNotation({
        attributeDice: 4,
        attribute: "Verstand",
        skillDice: 0,
        skill: "Wissen",
        weaponDice: 0
      })
    ).toBe("4d6{A}#Verstand");
  });

  it("ignores skill dice without a skill name", () => {
    expect(
      rollNotation({ attributeDice: 0, attribute: "Stärke", skillDice: 2 })
    ).toBe("");
  });

  it("has no notation without dice", () => {
    expect(rollNotation({ attributeDice: 0, attribute: "Stärke" })).toBe("");
  });
});

describe("countSuccesses", () => {
  it("counts sixes across all groups", () => {
    const groups = [
      group("Stärke", 6, 1, 6),
      group("Nahkampf", 6),
      group("Waffe", 2, 5)
    ];

    expect(countSuccesses(groups)).toBe(3);
  });

  it("counts nothing without sixes", () => {
    expect(countSuccesses([group("Stärke", 1, 2, 5)])).toBe(0);
  });
});

describe("attributeFailures", () => {
  it("counts ones in the attribute group only", () => {
    const groups = [
      group("Stärke", 1, 6, 1),
      group("Nahkampf", 1),
      group("Waffe", 1)
    ];

    expect(attributeFailures(groups, "Stärke")).toBe(2);
  });

  it("ignores other attributes", () => {
    expect(attributeFailures([group("Verstand", 1)], "Stärke")).toBe(0);
  });
});

describe("applyAttributeDamage", () => {
  it("adds damage to health", () => {
    const attribute = { value: 3, health: 0 };

    applyAttributeDamage(attribute, 2);

    expect(attribute.health).toBe(2);
  });

  it("caps health at the attribute value", () => {
    const attribute = { value: 3, health: 2 };

    applyAttributeDamage(attribute, 2);

    expect(attribute.health).toBe(3);
    expect(attribute.value).toBe(3);
  });
});
