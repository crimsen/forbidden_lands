import { describe, expect, it } from "vitest";
import {
  applyConsumableUse,
  consumableForItem,
  downgradeDie,
  resourceDieSides,
  resourceRollNotation,
  upgradeDie
} from "./consumables";

describe("upgradeDie", () => {
  it("raises one step, starting at W6", () => {
    expect(upgradeDie(null)).toBe("W6");
    expect(upgradeDie("W6")).toBe("W8");
    expect(upgradeDie("W10")).toBe("W12");
  });

  it("caps at W12", () => {
    expect(upgradeDie("W12")).toBe("W12");
  });
});

describe("downgradeDie", () => {
  it("lowers one step", () => {
    expect(downgradeDie("W12")).toBe("W10");
    expect(downgradeDie("W8")).toBe("W6");
  });

  it("empties on a W6 (or when already empty)", () => {
    expect(downgradeDie("W6")).toBeNull();
    expect(downgradeDie(null)).toBeNull();
  });
});

describe("consumableForItem", () => {
  it("maps arrow items with their kind", () => {
    expect(consumableForItem("Pfeile, Eisenspitze")).toBe(
      "Pfeile (Eisenspitze)"
    );
    expect(consumableForItem("Pfeile, Holzspitze")).toBe("Pfeile (Holzspitze)");
  });

  it("maps torches", () => {
    expect(consumableForItem("Fackeln")).toBe("Fackeln");
  });

  it("returns null for other items", () => {
    expect(consumableForItem("Seil, 10 Meter")).toBeNull();
  });
});

describe("resourceDieSides", () => {
  it("reads the sides from the die name", () => {
    expect(resourceDieSides("W6")).toBe(6);
    expect(resourceDieSides("W8")).toBe(8);
    expect(resourceDieSides("W10")).toBe(10);
    expect(resourceDieSides("W12")).toBe(12);
  });
});

describe("applyConsumableUse", () => {
  it("lowers one step on a 1 or 2", () => {
    expect(applyConsumableUse("W8", 1)).toBe("W6");
    expect(applyConsumableUse("W8", 2)).toBe("W6");
  });

  it("empties a W6 on a 1 or 2", () => {
    expect(applyConsumableUse("W6", 1)).toBeNull();
    expect(applyConsumableUse("W6", 2)).toBeNull();
  });

  it("keeps the die from 3 up", () => {
    expect(applyConsumableUse("W8", 3)).toBe("W8");
    expect(applyConsumableUse("W12", 12)).toBe("W12");
  });
});

describe("resourceRollNotation", () => {
  it("builds a single resource die with the name", () => {
    expect(resourceRollNotation("Nahrung", "W8")).toBe("1d8{R}#Nahrung");
  });

  it("strips brackets and operators from the label", () => {
    expect(resourceRollNotation("Pfeile (Holzspitze)", "W6")).toBe(
      "1d6{R}#Pfeile Holzspitze"
    );
  });
});
