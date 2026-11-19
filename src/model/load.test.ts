import { describe, expect, it } from "vitest";
import { carryCapacity, loadOf, packeselBonus } from "./load";

describe("loadOf", () => {
  it("maps the weight class to load units", () => {
    expect(loadOf("Winzig")).toBe(0);
    expect(loadOf("Leicht")).toBe(0.5);
    expect(loadOf("Normal")).toBe(1);
    expect(loadOf("Schwer")).toBe(2);
    expect(loadOf("–")).toBe(0);
  });

  it("multiplies by quantity", () => {
    expect(loadOf("Normal", 3)).toBe(3);
  });
});

describe("carryCapacity", () => {
  it("is double the strength", () => {
    expect(carryCapacity(5)).toBe(10);
  });
});

describe("packeselBonus", () => {
  it("gives +2/+5/+10 for levels 1..3", () => {
    expect(packeselBonus(0)).toBe(0);
    expect(packeselBonus(1)).toBe(2);
    expect(packeselBonus(2)).toBe(5);
    expect(packeselBonus(3)).toBe(10);
  });
});
