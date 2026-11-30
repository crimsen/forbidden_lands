/** Nachrichten der Owlbear-Bridge (siehe src-tauri/src/bridge.rs). */
export interface BridgeMessage {
  v?: number;
  type: string;
  id?: string;
  [key: string]: unknown;
}

export interface BridgeStatus {
  connected: boolean;
}

/** Eine Würfelgruppe der Dice+-Antwort (Auszug). */
export interface DiceGroup {
  description?: string;
  /** Marker aus der Notation, z. B. "A", "F", "W", "W8" (Modellwahl). */
  diceModel?: string;
  /** Würfelart der Gruppe, z. B. "d6", "d8". */
  diceType?: string;
  dice: { value: number; kept?: boolean }[];
  total: number;
}

/** Ergebnis eines Dice+-Wurfs (Auszug der Broadcast-Antwort). */
export interface DiceResult {
  totalValue: number;
  rollSummary: string;
  groups: DiceGroup[];
}

/** Wer den Wurf sehen darf (Dice+-Rolltarget). */
export type RollTarget = "everyone" | "self" | "dm" | "gm_only";

/** Auswahl im Wurf-Dialog. */
export const ROLL_TARGETS: { value: RollTarget; label: string }[] = [
  { value: "everyone", label: "Alle" },
  { value: "self", label: "Nur ich" },
  { value: "dm", label: "GM und ich" },
  { value: "gm_only", label: "Nur GM" }
];

/** Ziel aus einer Bridge-Nachricht; Unbekanntes fällt auf "everyone" zurück. */
export const rollTargetOf = (value: unknown): RollTarget =>
  typeof value === "string" && ROLL_TARGETS.some(entry => entry.value === value)
    ? (value as RollTarget)
    : "everyone";

/** Antwort der Extension: das komplette Dice+-Paket, Ergebnis unter `result`. */
export interface DiceResponse {
  playerName?: string;
  rollTarget?: RollTarget;
  result?: DiceResult;
}

export interface RollMessage extends BridgeMessage {
  result?: DiceResponse;
}

/** Zugriff auf die Bridge; die Infrastruktur liefert die Implementierung. */
export interface BridgeRepository {
  status(): Promise<boolean>;
  /** Kopplungscode der Extension (Anzeige in den Einstellungen). */
  token(): Promise<string>;
  /** Erzeugt einen neuen Kopplungscode und trennt die Extension. */
  regenerateToken(): Promise<string>;
  roll(notation: string, label: string, target: RollTarget): Promise<string>;
  /** Schickt eine beliebige Nachricht an die Extension (Frontend ist vertrauenswürdig). */
  send(message: BridgeMessage): Promise<void>;
  /** WSS-Relay-Adresse (leer = nur lokale Loopback-Bridge). */
  relayUrl(): Promise<string | null>;
  setRelayUrl(url: string): Promise<void>;
  listen(
    onMessage: (message: BridgeMessage) => void,
    onStatus: (connected: boolean) => void
  ): Promise<void>;
}
