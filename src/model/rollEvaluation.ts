import type { DiceGroup, DiceResult } from "./bridge";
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
  /** Bereits angerechnete 1en aus einem früheren Strapazieren. */
  appliedFailures: number;
  groups: CheckGroup[];
  canPush: boolean;
  pushLabel: string;
  pushCount: number;
}

/** Eine Abnutzungszeile des Rüstungswurfs (Wert und Obergrenze). */
export interface DegradationRow {
  id: string;
  name: string;
  value: number;
  max: number;
}

/** Auswertung eines Rüstungswurfs (Abnutzung, durchkommender Schaden). */
export interface ArmorEvaluation {
  kind: "armor";
  label: string;
  absorbed: number;
  /** Schaden nach Rüstung (auf Stärke). */
  damage: number;
  degradation: DegradationRow[];
  destroyed: string[];
  groups: CheckGroup[];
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

/** Würfelgruppen fürs Anzeigen aufbereiten (Erfolge, Artefakt-Markierung). */
const displayGroups = (groups: DiceGroup[]): CheckGroup[] =>
  groups.map(group => ({
    description: group.description ?? "Würfel",
    dice: group.dice.map(die => die.value),
    successes: groupSuccesses(group),
    artifact: isArtifactGroup(group)
  }));

/** Erfolge/Fehlschläge einer Probe; Strapazieren hängt an Erfolgen und Volk. */
export const evaluateCheck = (
  result: DiceResult,
  options: {
    label: string;
    attribute: string;
    appliedFailures: number;
    canPush: boolean;
    pushLabel: string;
    pushCount: number;
  }
): CheckEvaluation => ({
  kind: "check",
  label: options.label,
  successes: countSuccesses(result.groups),
  failures: attributeFailures(result.groups, options.attribute),
  appliedFailures: options.appliedFailures,
  groups: displayGroups(result.groups),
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
  const degradation: DegradationRow[] = entries.map(entry => {
    const banes =
      effective > 0
        ? groupBanes(result.groups, diceLabel(entry.armor.name))
        : 0;
    return {
      id: entry.id,
      name: entry.armor.name,
      value: Math.min(banes, entry.armor.rating),
      max: entry.armor.rating
    };
  });
  const destroyed = degradation
    .filter(row => row.max > 0 && row.max - row.value <= 0)
    .map(row => row.id);
  return {
    kind: "armor",
    label: "Rüstungswurf",
    absorbed,
    damage: effective,
    degradation,
    destroyed,
    groups: displayGroups(result.groups)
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
