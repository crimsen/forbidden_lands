import { describe, expect, it } from "vitest";
import { diffStates } from "./syncDiff";

const state = (attributes: Record<string, unknown>) =>
  JSON.stringify({ name: "Anna", attributes });

describe("diffStates", () => {
  it("meldet keinen Unterschied bei gleichem Zustand", () => {
    const json = state({ Stärke: { value: 3 } });
    expect(diffStates(json, json)).toEqual([]);
  });

  it("zeigt nur den abweichenden Pfad mit Label und beiden Werten", () => {
    const local = state({ Stärke: { value: 3 } });
    const remote = state({ Stärke: { value: 5 } });
    expect(diffStates(local, remote)).toEqual([
      {
        path: "attributes.Stärke.value",
        label: "Attribute · Stärke · Wert",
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
      {
        path: "notes",
        label: "Notizen",
        local: "–",
        remote: "Blei",
        changed: true
      }
    ]);
  });

  it("löst Ausrüstungslisten über den Namen auf", () => {
    const local = JSON.stringify({
      characterGear: { weapons: [{ data: { name: "Schwert" } }] }
    });
    const remote = JSON.stringify({
      characterGear: { weapons: [{ data: { name: "Axt" } }] }
    });
    expect(diffStates(local, remote)).toEqual([
      {
        path: "characterGear.weapons.0.data.name",
        label: "Ausrüstung · Waffen · Schwert · Name",
        local: "Schwert",
        remote: "Axt",
        changed: true
      }
    ]);
  });

  it("liefert mit includeUnchanged auch unveränderte Felder", () => {
    const json = JSON.stringify({ name: "Anna", notes: "x" });
    expect(diffStates(json, json, true)).toEqual([
      {
        path: "name",
        label: "Name",
        local: "Anna",
        remote: "Anna",
        changed: false
      },
      {
        path: "notes",
        label: "Notizen",
        local: "x",
        remote: "x",
        changed: false
      }
    ]);
  });

  it("lässt Layout und Entwürfe außen vor", () => {
    const local = JSON.stringify({
      name: "Anna",
      collapsedPanels: ["a"],
      skills: [{ name: "Kraft", value: 1, draft: 1 }]
    });
    const remote = JSON.stringify({
      name: "Anna",
      collapsedPanels: ["b"],
      skills: [{ name: "Kraft", value: 1, draft: 2 }]
    });
    expect(diffStates(local, remote)).toEqual([]);
  });

  it("wirft bei ungültigem JSON nicht", () => {
    expect(diffStates("{kaputt", "{kaputt")).toEqual([]);
  });
});
