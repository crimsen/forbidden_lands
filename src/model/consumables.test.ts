import { describe, expect, it } from "vitest";
import { downgradeDie, upgradeDie } from "./consumables";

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
