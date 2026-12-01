import { describe, expect, it } from "vitest";
import type { DiceGroup } from "./bridge";
import {
  applyAttributeDamage,
  attributeFailures,
  countSuccesses,
  diceLabel,
  dieSuccesses,
  groupBanes,
  groupSuccesses,
  isArtifactGroup,
  keptOnPush,
  pushNotation,
  rollNotation,
  tableRollValue
} from "./roll";

const group = (description: string, ...values: number[]): DiceGroup => ({
  description,
  dice: values.map(value => ({ value })),
  total: values.reduce((sum, value) => sum + value, 0)
});

const artifactGroup = (sides: 8 | 10 | 12, ...values: number[]): DiceGroup => ({
  ...group(`Artefakt W${sides}`, ...values),
  diceModel: `W${sides}`
});

describe("rollNotation", () => {
  it("builds attribute, skill and weapon groups", () => {
    expect(
      rollNotation({
        attributeDice: 3,
        attribute: "Stärke",
        skillDice: 2,
        skill: "Nahkampf",
        weaponDice: 1
      })
    ).toBe("3d6{A}#Stärke + 2d6{F}#Nahkampf + 1d6{W}#Waffe");
  });

  it("skips empty groups", () => {
    expect(
      rollNotation({
        attributeDice: 4,
        attribute: "Verstand",
        skillDice: 0,
        skill: "Wissen",
        weaponDice: 0
      })
    ).toBe("4d6{A}#Verstand");
  });

  it("ignores skill dice without a skill name", () => {
    expect(
      rollNotation({ attributeDice: 0, attribute: "Stärke", skillDice: 2 })
    ).toBe("");
  });

  it("has no notation without dice", () => {
    expect(rollNotation({ attributeDice: 0, attribute: "Stärke" })).toBe("");
  });

  it("appends artifact dice in ascending order", () => {
    expect(
      rollNotation({
        attributeDice: 0,
        attribute: "Stärke",
        artifacts: [
          { sides: 12, dice: 2 },
          { sides: 8, dice: 1 },
          { sides: 10, dice: 0 }
        ]
      })
    ).toBe("1d8{W8}#Artefakt W8 + 2d12{W12}#Artefakt W12");
  });

  it("keeps artifacts next to attribute, skill and weapon", () => {
    expect(
      rollNotation({
        attributeDice: 3,
        attribute: "Stärke",
        skillDice: 2,
        skill: "Nahkampf",
        weaponDice: 1,
        artifacts: [{ sides: 10, dice: 1 }]
      })
    ).toBe(
      "3d6{A}#Stärke + 2d6{F}#Nahkampf + 1d6{W}#Waffe + 1d10{W10}#Artefakt W10"
    );
  });
});

describe("tableRollValue", () => {
  it("reads tens then ones", () => {
    expect(tableRollValue([4, 2])).toBe(42);
    expect(tableRollValue([1, 1])).toBe(11);
    expect(tableRollValue([6, 6])).toBe(66);
  });
});

describe("countSuccesses", () => {
  it("counts successes across all groups", () => {
    const groups = [
      group("Stärke", 6, 1, 6),
      group("Nahkampf", 6),
      group("Waffe", 2, 5)
    ];

    expect(countSuccesses(groups)).toBe(3);
  });

  it("counts nothing without sixes", () => {
    expect(countSuccesses([group("Stärke", 1, 2, 5)])).toBe(0);
  });

  it("counts multiple successes from artifact dice", () => {
    expect(dieSuccesses(6)).toBe(1);
    expect(dieSuccesses(7)).toBe(1);
    expect(dieSuccesses(8)).toBe(2);
    expect(dieSuccesses(9)).toBe(2);
    expect(dieSuccesses(10)).toBe(3);
    expect(dieSuccesses(11)).toBe(3);
    expect(dieSuccesses(12)).toBe(4);
    expect(dieSuccesses(5)).toBe(0);
  });

  it("adds artifact successes to the roll", () => {
    const groups = [group("Stärke", 6), artifactGroup(8, 8, 6)];

    expect(countSuccesses(groups)).toBe(4);
  });
});

describe("groupSuccesses", () => {
  it("sums the success table of a W12 group", () => {
    expect(groupSuccesses(artifactGroup(12, 12, 10, 6))).toBe(4 + 3 + 1);
  });
});

describe("isArtifactGroup", () => {
  it("recognises the artifact markers", () => {
    expect(isArtifactGroup(artifactGroup(8, 6))).toBe(true);
    expect(isArtifactGroup(artifactGroup(10, 6))).toBe(true);
    expect(isArtifactGroup(artifactGroup(12, 6))).toBe(true);
    expect(isArtifactGroup(group("Waffe", 6))).toBe(false);
    expect(isArtifactGroup(group("Stärke", 6))).toBe(false);
  });
});

describe("groupBanes", () => {
  it("counts ones in the matching group", () => {
    const groups = [group("Rüstung", 1, 6, 1), group("Helm", 6)];

    expect(groupBanes(groups, "Rüstung")).toBe(2);
    expect(groupBanes(groups, "Helm")).toBe(0);
  });
});

describe("diceLabel", () => {
  it("strips brackets, commas and operators", () => {
    expect(diceLabel("Helm, offen")).toBe("Helm offen");
    expect(diceLabel("Pfeile (Holzspitze)")).toBe("Pfeile Holzspitze");
  });
});

describe("attributeFailures", () => {
  it("counts ones in the attribute group only", () => {
    const groups = [
      group("Stärke", 1, 6, 1),
      group("Nahkampf", 1),
      group("Waffe", 1)
    ];

    expect(attributeFailures(groups, "Stärke")).toBe(2);
  });

  it("ignores other attributes", () => {
    expect(attributeFailures([group("Verstand", 1)], "Stärke")).toBe(0);
  });
});

describe("applyAttributeDamage", () => {
  it("adds damage to health", () => {
    const attribute = { value: 3, health: 0 };

    applyAttributeDamage(attribute, 2);

    expect(attribute.health).toBe(2);
  });

  it("caps health at the attribute value", () => {
    const attribute = { value: 3, health: 2 };

    applyAttributeDamage(attribute, 2);

    expect(attribute.health).toBe(3);
    expect(attribute.value).toBe(3);
  });
});

describe("keptOnPush", () => {
  it("keeps ones and successes, drops the rest", () => {
    const kept = keptOnPush([group("Stärke", 1, 2, 3, 4, 5, 6)]);

    expect(kept).toHaveLength(1);
    expect(kept[0]?.dice.map(die => die.value)).toEqual([1, 6]);
  });

  it("drops groups without kept dice", () => {
    expect(keptOnPush([group("Nahkampf", 2, 3, 4, 5)])).toEqual([]);
  });
});

describe("pushNotation", () => {
  it("re-rolls only the dice that are neither 1 nor success", () => {
    expect(pushNotation([group("Stärke", 1, 2, 3, 4, 5, 6)])).toBe(
      "4d6#Stärke"
    );
  });

  it("uses the dice type of the group", () => {
    const artifact: DiceGroup = {
      description: "Artefakt W8",
      diceType: "d8",
      diceModel: "W8",
      dice: [1, 2, 6].map(value => ({ value })),
      total: 9
    };

    expect(pushNotation([artifact])).toBe("1d8#Artefakt W8");
  });

  it("returns an empty notation when nothing can be re-rolled", () => {
    expect(pushNotation([group("Stärke", 1, 6)])).toBe("");
  });
});
