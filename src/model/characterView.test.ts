import { describe, expect, it } from "vitest";
import { buildCharacterView } from "./characterView";
import { seedRuleset } from "./ruleset";
import type { CharacterState } from "./character";

const state = (): CharacterState => ({
  name: "Ayla",
  profession: "Kämpfer",
  kin: "Menschen",
  attributes: {
    Stärke: { value: 3, health: 1 },
    Geschicklichkeit: { value: 2, health: 0 },
    Verstand: { value: 2, health: 0 },
    Empathie: { value: 1, health: 0 }
  },
  appearance: { face: "", body: "", clothing: "" },
  pride: "",
  darkSecret: "",
  skills: [
    { name: "Nahkampf", attribute: "Stärke", value: 2, draft: 2 },
    { name: "Heimlichkeit", attribute: "Geschicklichkeit", value: 0, draft: 0 }
  ],
  xp: 0,
  advancedMode: false,
  talents: [],
  characterGear: {
    weapons: [
      {
        id: "w1",
        equipped: true,
        data: {
          name: "Schwert",
          grip: "1H",
          bonus: "+2",
          damage: 2,
          range: "Arm",
          properties: "",
          weight: "Normal",
          price: null,
          notes: ""
        }
      }
    ],
    armor: [
      {
        id: "a1",
        equipped: true,
        data: {
          name: "Lederrüstung",
          part: "Körper",
          rating: 2,
          weight: "Leicht",
          properties: "",
          price: null,
          notes: ""
        }
      }
    ],
    consumables: [
      { id: "c1", equipped: true, data: { name: "Nahrung", die: "W6" } }
    ],
    items: []
  },
  mounts: [
    {
      id: "m1",
      name: "Bella",
      animalName: "Pferd",
      strength: { value: 2, health: 0 },
      agility: { value: 1, health: 0 },
      movement: 2,
      skills: "",
      attack: "",
      damage: "",
      dead: false,
      gear: {
        weapons: [],
        armor: [],
        consumables: [],
        items: [
          {
            id: "i1",
            equipped: true,
            data: {
              name: "Seil",
              weight: "Normal",
              quantity: 1,
              price: "",
              description: ""
            }
          }
        ]
      }
    }
  ],
  willpower: 0,
  reputation: 0,
  spellbook: [],
  notes: "",
  money: { gold: 0, silver: 0, copper: 0 },
  criticalInjury: "",
  activeStates: [],
  collapsedPanels: []
});

describe("buildCharacterView", () => {
  it("erzeugt Wurf-Buttons für Attribute, Fertigkeiten, Waffen und Rüstung", () => {
    const view = buildCharacterView(state(), seedRuleset());
    const groups = view.rolls.map(roll => roll.group);
    expect(groups).toContain("attribute");
    expect(groups).toContain("skill");
    expect(groups).toContain("weapon");
    expect(groups).toContain("armor");
    expect(groups).toContain("consumable");
    expect(groups).toContain("event");

    const strength = view.rolls.find(roll => roll.id === "attribute:Stärke");
    // Attributwürfel = Wert − Schaden = 3 − 1 = 2.
    expect(strength?.notation).toContain("2d6{A}#Stärke");

    const consumable = view.rolls.find(roll => roll.group === "consumable");
    expect(consumable?.params).toEqual({ kind: "consumable", refId: "c1" });
  });

  it("berechnet die Traglast aus Stärke und Talent", () => {
    const view = buildCharacterView(state(), seedRuleset());
    // Stärke 3 → doppelte Traglast 6.
    expect(view.derived.capacity).toBe(6);
    expect(view.derived.remainingLoad).toBeLessThanOrEqual(6);
  });

  it("liefert Waffenoptionen und einen freien Wurf", () => {
    const view = buildCharacterView(state(), seedRuleset());
    expect(view.derived.weaponOptions).toEqual([
      { id: "w1", name: "Schwert", label: "Schwert (+2)", dice: 2 }
    ]);
    const free = view.rolls.find(roll => roll.group === "free");
    expect(free?.params.kind).toBe("check");
  });

  it("liefert die Traglast je Reittier", () => {
    const view = buildCharacterView(state(), seedRuleset());
    // Stärke 2 → Kapazität 4; ein Normal-Gegenstand → Last 1.
    expect(view.derived.mountLoads).toEqual([
      { id: "m1", load: 1, capacity: 4 }
    ]);
  });
});
