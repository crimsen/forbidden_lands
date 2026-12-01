import { describe, expect, it } from "vitest";
import {
  armorDice,
  armorRollNotation,
  blankArmor,
  damageAfterArmor,
  degradeArmorRating
} from "./armor";

const piece = (rating: number) => ({ ...blankArmor("Körper"), rating });

describe("armorDice", () => {
  it("sums the armor ratings", () => {
    expect(armorDice([piece(2), piece(3), piece(1)])).toBe(6);
  });

  it("adds natural armor", () => {
    expect(armorDice([piece(2)], 3)).toBe(5);
  });

  it("is zero without armor", () => {
    expect(armorDice([])).toBe(0);
  });
});

describe("damageAfterArmor", () => {
  it("subtracts the absorbed damage", () => {
    expect(damageAfterArmor(5, 2)).toBe(3);
  });

  it("never goes below zero", () => {
    expect(damageAfterArmor(2, 5)).toBe(0);
    expect(damageAfterArmor(4, 4)).toBe(0);
  });
});

describe("armorRollNotation", () => {
  it("builds one group per armor piece", () => {
    const pieces = [
      { ...blankArmor("Körper"), name: "Lederrüstung", rating: 2 },
      { ...blankArmor("Kopf"), name: "Helm, offen", rating: 2 },
      { ...blankArmor("Schild"), name: "Schild, klein", rating: 1 }
    ];

    expect(armorRollNotation(pieces)).toBe(
      "2d6{R}#Lederrüstung + 2d6{R}#Helm offen + 1d6{R}#Schild klein"
    );
  });

  it("skips pieces without a rating", () => {
    expect(armorRollNotation([{ ...blankArmor("Körper"), rating: 0 }])).toBe(
      ""
    );
  });

  it("adds natural armor as its own group", () => {
    const pieces = [
      { ...blankArmor("Körper"), name: "Lederrüstung", rating: 2 }
    ];

    expect(armorRollNotation(pieces, 3)).toBe(
      "2d6{R}#Lederrüstung + 3d6{R}#Natürliche Rüstung"
    );
    expect(armorRollNotation([], 2)).toBe("2d6{R}#Natürliche Rüstung");
  });
});

describe("degradeArmorRating", () => {
  it("lowers the rating", () => {
    expect(degradeArmorRating(6, 2)).toBe(4);
  });

  it("never goes below zero", () => {
    expect(degradeArmorRating(1, 3)).toBe(0);
  });
});
