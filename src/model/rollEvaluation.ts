import type { DiceResult } from "./bridge";
import {
  attributeFailures,
  countSuccesses,
  diceLabel,
  groupBanes,
  groupSuccesses,
  isArtifactGroup,
  tableRollValue
} from "./roll";
import { damageAfterArmor, type ArmorItem } from "./armor";
import { applyConsumableUse, type ResourceDie } from "./consumables";

/** Eine Würfelgruppe, wie die Extension sie anzeigt (ohne Regeln dort). */
export interface CheckGroup {
  description: string;
  dice: number[];
  successes: number;
  artifact: boolean;
}

/** Auswertung einer Probe (Erfolge, Attribut-1en, Strapazieren). */
export interface CheckEvaluation {
  kind: "check";
  label: string;
  successes: number;
  failures: number;
  groups: CheckGroup[];
  canPush: boolean;
  pushLabel: string;
  pushCount: number;
}

/** Auswertung eines Rüstungswurfs (Abnutzung, durchkommender Schaden). */
export interface ArmorEvaluation {
  kind: "armor";
  label: string;
  absorbed: number;
  /** Schaden nach Rüstung (auf Stärke). */
  damage: number;
  degraded: { id: string; amount: number }[];
  destroyed: string[];
}

/** Auswertung eines Verbrauchsgut-Wurfs (Ressourcenwürfel). */
export interface ConsumableEvaluation {
  kind: "consumable";
  refId: string;
  dieBefore: ResourceDie | null;
  dieAfter: ResourceDie | null;
  value: number;
}

/** Auswertung eines Tabellenwurfs (z. B. Ereignis T66). */
export interface EventEvaluation {
  kind: "event";
  label: string;
  value: number;
}

export type RollEvaluation =
  | CheckEvaluation
  | ArmorEvaluation
  | ConsumableEvaluation
  | EventEvaluation;

/** Erfolge/Fehlschläge einer Probe; Strapazieren hängt an Erfolgen und Volk. */
export const evaluateCheck = (
  result: DiceResult,
  options: {
    label: string;
    attribute: string;
    canPush: boolean;
    pushLabel: string;
    pushCount: number;
  }
): CheckEvaluation => ({
  kind: "check",
  label: options.label,
  successes: countSuccesses(result.groups),
  failures: attributeFailures(result.groups, options.attribute),
  groups: result.groups.map(group => ({
    description: group.description ?? "Würfel",
    dice: group.dice.map(die => die.value),
    successes: groupSuccesses(group),
    artifact: isArtifactGroup(group)
  })),
  canPush: options.canPush,
  pushLabel: options.pushLabel,
  pushCount: options.pushCount
});

/** Rüstungswurf: 6en absorbieren, 1en je Teil senken den Rüstungsschutz. */
export const evaluateArmor = (
  result: DiceResult,
  entries: { id: string; armor: ArmorItem }[],
  damage: number
): ArmorEvaluation => {
  const absorbed = countSuccesses(result.groups);
  const effective = damageAfterArmor(damage, absorbed);
  const degraded: { id: string; amount: number }[] = [];
  const destroyed: string[] = [];
  if (effective > 0) {
    for (const entry of entries) {
      const banes = groupBanes(result.groups, diceLabel(entry.armor.name));
      const amount = Math.min(banes, entry.armor.rating);
      if (amount > 0) degraded.push({ id: entry.id, amount });
      if (entry.armor.rating - amount <= 0) destroyed.push(entry.id);
    }
  }
  return {
    kind: "armor",
    label: "Rüstungswurf",
    absorbed,
    damage: effective,
    degraded,
    destroyed
  };
};

/** Verbrauchsgut: 1–2 senkt den Ressourcenwürfel eine Stufe. */
export const evaluateConsumable = (
  result: DiceResult,
  refId: string,
  die: ResourceDie | null
): ConsumableEvaluation => {
  const value = result.groups[0]?.dice[0]?.value ?? 0;
  return {
    kind: "consumable",
    refId,
    dieBefore: die,
    dieAfter: applyConsumableUse(die, value),
    value
  };
};

/** Tabellenwurf: Zehner/Einer aus den ersten beiden Würfeln, sonst Summe. */
export const evaluateEvent = (result: DiceResult): EventEvaluation => {
  const digits = result.groups[0]?.dice.map(die => die.value) ?? [];
  return {
    kind: "event",
    label: "Ereigniswurf",
    value: digits.length > 0 ? tableRollValue(digits) : result.totalValue
  };
};
