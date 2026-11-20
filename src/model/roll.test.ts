import { describe, expect, it } from "vitest";
import { rollNotation } from "./roll";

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
