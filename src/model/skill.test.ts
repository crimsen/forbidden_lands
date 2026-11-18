import { describe, expect, it } from "vitest";
import { skillRaiseCost, skillRaiseTotal } from "./skill";

describe("skillRaiseCost", () => {
  it("costs the new value times five", () => {
    expect(skillRaiseCost(1)).toBe(5);
    expect(skillRaiseCost(4)).toBe(20);
  });
});

describe("skillRaiseTotal", () => {
  it("sums the single steps cumulatively", () => {
    expect(skillRaiseTotal(2, 4)).toBe(15 + 20);
  });

  it("is zero without a raise", () => {
    expect(skillRaiseTotal(3, 3)).toBe(0);
    expect(skillRaiseTotal(3, 1)).toBe(0);
  });
});
