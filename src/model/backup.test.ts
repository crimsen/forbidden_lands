import { describe, expect, it } from "vitest";
import type { CharacterState } from "./character";
import { defaultLayout, PANELS } from "./layout";
import {
  fileNameFor,
  parseCharacterFile,
  parseLayoutFile,
  serializeCharacterFile,
  serializeLayoutFile
} from "./backup";

const state = { name: "Held", xp: 3 } as unknown as CharacterState;

describe("Layout-Datei", () => {
  it("liest das Geschriebene wieder ein", () => {
    const layout = [
      { id: "notes", span: 6 },
      ...defaultLayout().filter(entry => entry.id !== "notes")
    ];

    expect(parseLayoutFile(serializeLayoutFile(layout))).toEqual(layout);
  });

  it("normalisiert fremde Breiten und ergänzt fehlende Panels", () => {
    const raw = JSON.stringify({
      kind: "forbidden-lands-layout",
      version: 1,
      layout: [{ id: "notes", span: 99 }]
    });

    const layout = parseLayoutFile(raw);
    expect(layout).toHaveLength(PANELS.length);
    expect(layout.find(entry => entry.id === "notes")?.span).toBe(12);
  });

  it("lehnt fremde oder kaputte Dateien ab", () => {
    expect(() => parseLayoutFile("kaputt")).toThrow();
    expect(() =>
      parseLayoutFile(JSON.stringify({ kind: "etwas-anderes" }))
    ).toThrow();
  });
});

describe("Charakter-Datei", () => {
  it("liest das Geschriebene wieder ein", () => {
    const file = {
      kind: "forbidden-lands-character" as const,
      version: 1,
      id: "c1",
      name: "Held",
      picture: "data:image/png;base64,AAAA",
      state
    };

    expect(parseCharacterFile(serializeCharacterFile(file))).toEqual(file);
  });

  it("setzt fehlende optionale Felder auf null", () => {
    const raw = JSON.stringify({
      kind: "forbidden-lands-character",
      id: "c1",
      name: "Held",
      state
    });

    expect(parseCharacterFile(raw)).toMatchObject({
      picture: null,
      version: 0
    });
  });

  it("lehnt fremde Dateien ab", () => {
    expect(() =>
      parseCharacterFile(JSON.stringify({ kind: "forbidden-lands-layout" }))
    ).toThrow();
    expect(() =>
      parseCharacterFile(JSON.stringify({ kind: "forbidden-lands-character" }))
    ).toThrow();
  });
});

describe("fileNameFor", () => {
  it("entfernt Pfad- und Sonderzeichen", () => {
    expect(fileNameFor("Grim/Iron: der 2.", "charakter")).toBe(
      "GrimIron der 2.json"
    );
    expect(fileNameFor("///", "charakter")).toBe("charakter.json");
  });
});
