/** Vergleich zweier Cloud-Sync-Stände (lokal vs. Server) für den Konfliktdialog. */

export interface StateDiff {
  /** Punktpfad im Zustand, z. B. "attributes.Stärke.value". */
  path: string;
  local: string;
  remote: string;
}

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
    const keys = Object.keys(value);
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

/** Liefert nur die abweichenden Pfade zwischen lokalem und Serverstand. */
export const diffStates = (
  localJson: string,
  remoteJson: string
): StateDiff[] => {
  const local = new Map<string, string>();
  const remote = new Map<string, string>();
  flatten(parse(localJson), "", local);
  flatten(parse(remoteJson), "", remote);

  const paths = [...new Set([...local.keys(), ...remote.keys()])].sort();
  return paths
    .filter(path => local.get(path) !== remote.get(path))
    .map(path => ({
      path,
      local: local.has(path) ? (local.get(path) ?? "") : "–",
      remote: remote.has(path) ? (remote.get(path) ?? "") : "–"
    }));
};
