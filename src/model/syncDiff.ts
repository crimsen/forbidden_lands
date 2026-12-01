/** Vergleich zweier Cloud-Sync-Stände (lokal vs. Server) für den Konfliktdialog. */

import { labelForPath } from "./syncLabels";

export interface StateDiff {
  /** Punktpfad im Zustand, z. B. "attributes.Stärke.value". */
  path: string;
  /** Lesbare Bezeichnung ("Attribute · Stärke · Wert"). */
  label: string;
  local: string;
  remote: string;
  /** true, wenn sich der Wert zwischen lokal und Server unterscheidet. */
  changed: boolean;
}

/** Felder ohne Nutzerbedeutung (Layout, unbestätigte Eingaben) überspringen. */
const IGNORED_KEYS = new Set(["collapsedPanels", "draft"]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Anzeigetext eines Blattwerts (nie `[object Object]`). */
const leafText = (value: unknown): string => {
  switch (typeof value) {
    case "string":
      return value;
    case "number":
    case "boolean":
    case "bigint":
      return value.toString();
    case "symbol":
      return value.description ?? "Symbol";
    case "function":
      return "Funktion";
    default:
      return value === null ? "null" : "undefined";
  }
};

/** Flacht verschachtelte Werte zu "Pfad → Anzeigetext" ab (Arrays über Indizes). */
const flatten = (
  value: unknown,
  path: string,
  out: Map<string, string>
): void => {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      out.set(path, "[]");
      return;
    }
    value.forEach((entry, index) => flatten(entry, `${path}.${index}`, out));
    return;
  }
  if (isRecord(value)) {
    const keys = Object.keys(value).filter(key => !IGNORED_KEYS.has(key));
    if (keys.length === 0) {
      out.set(path, "{}");
      return;
    }
    for (const key of keys)
      flatten(value[key], path ? `${path}.${key}` : key, out);
    return;
  }
  out.set(path, leafText(value));
};

/** Ungültiges JSON wird als Roh-Text behandelt, damit der Vergleich nie wirft. */
const parse = (json: string): unknown => {
  try {
    return JSON.parse(json);
  } catch {
    return json;
  }
};

/**
 * Vergleicht zwei Zustände Pfad für Pfad. Standardmäßig nur die abweichenden
 * Felder; mit `includeUnchanged` alle (für die Umschaltung „Alle Felder“).
 */
export const diffStates = (
  localJson: string,
  remoteJson: string,
  includeUnchanged = false
): StateDiff[] => {
  const localState = parse(localJson);
  const remoteState = parse(remoteJson);
  const local = new Map<string, string>();
  const remote = new Map<string, string>();
  flatten(localState, "", local);
  flatten(remoteState, "", remote);

  const paths = [...new Set([...local.keys(), ...remote.keys()])].sort();
  return paths
    .map(path => ({
      path,
      // Namen aus dem Stand nehmen, in dem der Pfad vorkommt.
      label: labelForPath(local.has(path) ? localState : remoteState, path),
      local: local.has(path) ? (local.get(path) ?? "") : "–",
      remote: remote.has(path) ? (remote.get(path) ?? "") : "–",
      changed: local.get(path) !== remote.get(path)
    }))
    .filter(row => includeUnchanged || row.changed);
};
