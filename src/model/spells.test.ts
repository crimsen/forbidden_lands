import { describe, expect, it } from "vitest";
import { availableSpells, disciplineRank, SPELLS } from "./spells";

describe("SPELLS data", () => {
  it("every spell has range, duration and a description", () => {
    for (const spell of SPELLS) {
      expect(spell.reach, spell.name).not.toBe("");
      expect(spell.duration, spell.name).not.toBe("");
      expect(spell.effect.trim(), spell.name).not.toBe("");
    }
  });
});

describe("disciplineRank", () => {
  it("reads the rank of the matching magic talent", () => {
    expect(disciplineRank("Heilung", { "Weg der Heilung": 2 })).toBe(2);
    expect(disciplineRank("Heilung", {})).toBe(0);
  });

  it("uses the highest magic talent for general spells", () => {
    expect(
      disciplineRank("Allgemein", { "Weg der Heilung": 1, "Weg des Bluts": 3 })
    ).toBe(3);
  });
});

describe("availableSpells", () => {
  it("shows only spells up to the discipline rank", () => {
    const spells = availableSpells(SPELLS, { "Weg der Heilung": 2 });

    expect(spells.some(spell => spell.name === "Seelenheilung")).toBe(true);
    expect(spells.some(spell => spell.name === "Wiederbelebung")).toBe(false);
  });

  it("opens general spells with the highest magic talent", () => {
    const spells = availableSpells(SPELLS, { "Weg des Bluts": 3 });

    expect(spells.some(spell => spell.name === "Magie binden")).toBe(true);
  });

  it("shows nothing without a magic talent", () => {
    expect(availableSpells(SPELLS, {})).toEqual([]);
  });
});
