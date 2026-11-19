import type { GearWeight } from "./weapons";

/** Gewichtsklasse → belegte "Gegenstände" (Traglast). */
export const GEAR_LOAD: Record<GearWeight, number> = {
  Winzig: 0,
  Leicht: 0.5,
  Normal: 1,
  Schwer: 2,
  "–": 0
};

export const loadOf = (weight: GearWeight, quantity = 1) =>
  GEAR_LOAD[weight] * quantity;

/** Man kann Gegenstände in Höhe der doppelten Stärke tragen. */
export const carryCapacity = (strength: number) => strength * 2;

// Talent Packesel: +2/+5/+10 Gegenstände für Stufe 0..3
export const PACKESEL_BONUS = [0, 2, 5, 10];
export const packeselBonus = (level: number) => PACKESEL_BONUS[level] ?? 0;
