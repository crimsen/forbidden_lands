import { describe, expect, it } from "vitest";
import { labelForPath } from "./syncLabels";

const state = {
  name: "Anna",
  attributes: { Stärke: { value: 3, health: 1 } },
  appearance: { face: "x", body: "", clothing: "" },
  money: { gold: 1, silver: 2, copper: 3 },
  skills: [{ name: "Kraft", attribute: "Stärke", value: 2, draft: 0 }],
  talents: [{ name: "Axtkämpfer", level: 2, draft: 0 }],
  characterGear: {
    weapons: [{ id: "w1", equipped: true, data: { name: "Schwert" } }]
  },
  mounts: [{ name: "Fury", animalName: "Pferd", movement: 12 }]
};

describe("labelForPath", () => {
  it("übersetzt Attribut und Wert", () => {
    expect(labelForPath(state, "attributes.Stärke.value")).toBe(
      "Attribute · Stärke · Wert"
    );
  });

  it("nennt den Attributschaden Schaden", () => {
    expect(labelForPath(state, "attributes.Stärke.health")).toBe(
      "Attribute · Stärke · Schaden"
    );
  });

  it("löst Ausrüstung über den Namen auf (data wird übersprungen)", () => {
    expect(labelForPath(state, "characterGear.weapons.0.data.name")).toBe(
      "Ausrüstung · Waffen · Schwert · Name"
    );
  });

  it("löst eine Fertigkeit über den Namen auf", () => {
    expect(labelForPath(state, "skills.0.value")).toBe(
      "Fertigkeiten · Kraft · Wert"
    );
  });

  it("nennt die Talentstufe", () => {
    expect(labelForPath(state, "talents.0.level")).toBe(
      "Talente · Axtkämpfer · Stufe"
    );
  });

  it("nutzt den Reittiernamen", () => {
    expect(labelForPath(state, "mounts.0.movement")).toBe(
      "Reittiere · Fury · Bewegung"
    );
  });

  it("nennt das Geld", () => {
    expect(labelForPath(state, "money.gold")).toBe("Geld · Gold");
  });

  it("benennt Zeichenketten-Listen über den Wert", () => {
    expect(labelForPath({ spellbook: ["Feuerball"] }, "spellbook.0")).toBe(
      "Zauberbuch · Feuerball"
    );
  });

  it("lässt Unbekanntes roh", () => {
    expect(labelForPath(state, "foo.bar")).toBe("foo · bar");
  });

  it("fällt ohne Zustand nicht aus", () => {
    expect(labelForPath(null, "attributes.Stärke.value")).toBe(
      "Attribute · Stärke · Wert"
    );
  });
});
