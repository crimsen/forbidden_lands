import { describe, expect, it } from "vitest";
import { gearWeight, weaponBonusDice, weaponWeight } from "./weapons";

describe("gearWeight", () => {
  it("derives the weight from the properties", () => {
    expect(gearWeight("Leicht")).toBe("Leicht");
    expect(gearWeight("Schwerer Gegenstand")).toBe("Schwer");
    expect(gearWeight("Winzig")).toBe("Winzig");
    expect(gearWeight("–")).toBe("Normal");
  });
});

describe("weaponWeight", () => {
  it("derives the weight from the properties", () => {
    expect(weaponWeight("Messer", "Leicht, Stich")).toBe("Leicht");
    expect(weaponWeight("Langschwert", "Schwer, Scharf")).toBe("Schwer");
    expect(weaponWeight("Etwas", "Winzig")).toBe("Winzig");
    expect(weaponWeight("Kriegsflegel", "Stumpf")).toBe("Normal");
    expect(weaponWeight("Wurfaxt", "")).toBe("Normal");
  });

  it("treats Unbewaffnet as weightless", () => {
    expect(weaponWeight("Unbewaffnet", "Stumpf")).toBe("–");
  });
});

describe("weaponBonusDice", () => {
  it("parses the bonus into dice", () => {
    expect(weaponBonusDice("+1")).toBe(1);
    expect(weaponBonusDice("+2")).toBe(2);
    expect(weaponBonusDice("–")).toBe(0);
  });
});
