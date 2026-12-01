import { describe, expect, it } from "vitest";
import { diffStates } from "./syncDiff";

const state = (attributes: Record<string, unknown>) =>
  JSON.stringify({ name: "Anna", attributes });

describe("diffStates", () => {
  it("meldet keinen Unterschied bei gleichem Zustand", () => {
    const json = state({ Stärke: { value: 3 } });
    expect(diffStates(json, json)).toEqual([]);
  });

  it("zeigt nur den abweichenden Pfad mit beiden Werten", () => {
    const local = state({ Stärke: { value: 3 } });
    const remote = state({ Stärke: { value: 5 } });
    expect(diffStates(local, remote)).toEqual([
      {
        path: "attributes.Stärke.value",
        local: "3",
        remote: "5",
        changed: true
      }
    ]);
  });

  it("markiert fehlende Felder mit einem Gedankenstrich", () => {
    const local = JSON.stringify({ name: "Anna" });
    const remote = JSON.stringify({ name: "Anna", notes: "Blei" });
    expect(diffStates(local, remote)).toEqual([
      { path: "notes", local: "–", remote: "Blei", changed: true }
    ]);
  });

  it("vergleicht Listen über ihre Indizes", () => {
    const local = JSON.stringify({ gear: [{ name: "Schwert" }] });
    const remote = JSON.stringify({ gear: [{ name: "Axt" }] });
    expect(diffStates(local, remote)).toEqual([
      { path: "gear.0.name", local: "Schwert", remote: "Axt", changed: true }
    ]);
  });

  it("liefert mit includeUnchanged auch unveränderte Felder", () => {
    const json = JSON.stringify({ name: "Anna", notes: "x" });
    expect(diffStates(json, json, true)).toEqual([
      { path: "name", local: "Anna", remote: "Anna", changed: false },
      { path: "notes", local: "x", remote: "x", changed: false }
    ]);
  });

  it("wirft bei ungültigem JSON nicht", () => {
    expect(diffStates("{kaputt", "{kaputt")).toEqual([]);
  });
});
