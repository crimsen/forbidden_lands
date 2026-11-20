import type { CharacterState } from "./character";
import { normalizeLayout, type PanelLayout } from "./layout";

/** Kennung im Kopf der Datei, damit Importe die Art erkennen. */
export const LAYOUT_FILE_KIND = "forbidden-lands-layout";
export const CHARACTER_FILE_KIND = "forbidden-lands-character";
export const BACKUP_FILE_VERSION = 1;

export interface LayoutFile {
  kind: typeof LAYOUT_FILE_KIND;
  version: number;
  layout: PanelLayout;
}

export interface CharacterFile {
  kind: typeof CHARACTER_FILE_KIND;
  version: number;
  /** Ursprungs-ID; beim Import entscheidet sie über „Ersetzen“. */
  id: string;
  name: string;
  /** Data-URL des Bildes oder null. */
  picture: string | null;
  state: CharacterState;
}

const parseObject = (json: string): Record<string, unknown> => {
  const parsed: unknown = JSON.parse(json);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Ungültige Datei");
  }
  return parsed as Record<string, unknown>;
};

/** Dateiname ohne Sonderzeichen, damit der Speichern-Dialog ihn annimmt. */
export const fileNameFor = (name: string, fallback: string): string => {
  const cleaned = name.replace(/[^\p{L}\p{N} _-]/gu, "").trim();
  return `${cleaned || fallback}.json`;
};

export const serializeLayoutFile = (layout: PanelLayout): string =>
  JSON.stringify(
    { kind: LAYOUT_FILE_KIND, version: BACKUP_FILE_VERSION, layout },
    null,
    2
  );

/** Liest eine Layout-Datei; unbekannte Panels/Breiten werden normalisiert. */
export const parseLayoutFile = (json: string): PanelLayout => {
  const data = parseObject(json);
  if (data.kind !== LAYOUT_FILE_KIND) throw new Error("Keine Layout-Datei");
  return normalizeLayout(data.layout);
};

export const serializeCharacterFile = (file: CharacterFile): string =>
  JSON.stringify(
    { ...file, kind: CHARACTER_FILE_KIND, version: BACKUP_FILE_VERSION },
    null,
    2
  );

export const parseCharacterFile = (json: string): CharacterFile => {
  const data = parseObject(json);
  if (data.kind !== CHARACTER_FILE_KIND) {
    throw new Error("Keine Charakter-Datei");
  }
  if (!data.state || typeof data.state !== "object") {
    throw new Error("Charakter-Datei ohne Zustand");
  }
  return {
    kind: CHARACTER_FILE_KIND,
    version: typeof data.version === "number" ? data.version : 0,
    id: typeof data.id === "string" ? data.id : "",
    name: typeof data.name === "string" ? data.name : "",
    picture: typeof data.picture === "string" ? data.picture : null,
    state: data.state as CharacterState
  };
};
