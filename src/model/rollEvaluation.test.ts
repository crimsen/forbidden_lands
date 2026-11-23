import { describe, expect, it } from "vitest";
import type { DiceGroup, DiceResult } from "./bridge";
import {
  evaluateArmor,
  evaluateCheck,
  evaluateConsumable,
  evaluateEvent
} from "./rollEvaluation";

const result = (groups: DiceGroup[], totalValue = 0): DiceResult => ({
  totalValue,
  rollSummary: "",
  groups
});

const group = (
  description: string,
  dice: number[],
  diceModel?: string
): DiceGroup => ({
  description,
  ...(diceModel ? { diceModel } : {}),
  dice: dice.map(value => ({ value })),
  total: dice.reduce((sum, value) => sum + value, 0)
});

describe("evaluateCheck", () => {
  it("zählt Erfolge und Attribut-1en", () => {
    const evaluation = evaluateCheck(
      result([group("Stärke", [6, 1, 3], "A"), group("Nahkampf", [6, 4], "F")]),
      {
        label: "Nahkampf (Stärke)",
        attribute: "Stärke",
        appliedFailures: 0,
        canPush: true,
        pushLabel: "Strapazieren",
        pushCount: 0
      }
    );
    expect(evaluation.successes).toBe(2);
    expect(evaluation.failures).toBe(1);
    expect(evaluation.canPush).toBe(true);
  });
});

describe("evaluateArmor", () => {
  it("absorbiert 6en und nutzt 1en zur Abnutzung", () => {
    const evaluation = evaluateArmor(
      result([group("Lederrüstung", [6, 1, 1], "R")]),
      [
        {
          id: "a1",
          armor: {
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
      5
    );
    expect(evaluation.absorbed).toBe(1);
    expect(evaluation.damage).toBe(4);
    expect(evaluation.degradation).toEqual([
      { id: "a1", name: "Lederrüstung", value: 2, max: 2 }
    ]);
    expect(evaluation.destroyed).toEqual(["a1"]);
  });

  it("nutzt keine Rüstung, wenn kein Schaden durchkommt", () => {
    const evaluation = evaluateArmor(
      result([group("Lederrüstung", [6, 6, 1], "R")]),
      [
        {
          id: "a1",
          armor: {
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
      1
    );
    expect(evaluation.damage).toBe(0);
    expect(evaluation.degradation).toEqual([
      { id: "a1", name: "Lederrüstung", value: 0, max: 2 }
    ]);
    expect(evaluation.destroyed).toEqual([]);
  });
});

describe("evaluateConsumable", () => {
  it("senkt den Würfel bei 1–2", () => {
    expect(
      evaluateConsumable(result([group("Nahrung", [2], "R")]), "c1", "W8")
        .dieAfter
    ).toBe("W6");
    expect(
      evaluateConsumable(result([group("Nahrung", [5], "R")]), "c1", "W8")
        .dieAfter
    ).toBe("W8");
  });
});

describe("evaluateEvent", () => {
  it("liest Zehner/Einer aus den ersten beiden Würfeln", () => {
    expect(evaluateEvent(result([group("Ereigniswurf", [3, 4])])).value).toBe(
      34
    );
  });
});
