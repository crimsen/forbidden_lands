import { describe, expect, it } from "vitest";
import { findState, STATES } from "./states";

describe("Zustände", () => {
  it("hat eindeutige IDs und gefüllte Felder", () => {
    const ids = new Set<string>();
    for (const state of STATES) {
      expect(state.id).toBeTruthy();
      expect(state.name).toBeTruthy();
      expect(state.icon).toMatch(/^mdi-/);
      expect(state.rule).toBeTruthy();
      expect(ids.has(state.id)).toBe(false);
      ids.add(state.id);
    }
  });

  it("findet einen Zustand über die ID", () => {
    expect(findState(STATES, "hungrig")?.name).toBe("Hungrig");
    expect(findState(STATES, "gibtsnicht")).toBeUndefined();
  });
});
