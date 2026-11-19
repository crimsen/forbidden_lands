import { describe, expect, it } from "vitest";
import { weaponWeight } from "./weapons";

describe("weaponWeight", () => {
  it("derives the weight from the properties", () => {
    expect(weaponWeight("Messer", "Leicht, Stich")).toBe("Leicht");
    expect(weaponWeight("Langschwert", "Schwer, Scharf")).toBe("Schwer");
    expect(weaponWeight("Etwas", "Winzig")).toBe("Winzig");
    expect(weaponWeight("Flegel", "Stumpf")).toBe("Normal");
    expect(weaponWeight("Wurfaxt", "")).toBe("Normal");
  });

  it("treats Unbewaffnet as weightless", () => {
    expect(weaponWeight("Unbewaffnet", "Stumpf")).toBe("–");
  });
});
