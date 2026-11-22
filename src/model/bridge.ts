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

/** Antwort der Extension: das komplette Dice+-Paket, Ergebnis unter `result`. */
export interface DiceResponse {
  playerName?: string;
  rollTarget?: string;
  result?: DiceResult;
}

export interface RollMessage extends BridgeMessage {
  result?: DiceResponse;
}

/** Zugriff auf die Bridge; die Infrastruktur liefert die Implementierung. */
export interface BridgeRepository {
  status(): Promise<boolean>;
  roll(notation: string, label: string): Promise<string>;
  listen(
    onMessage: (message: BridgeMessage) => void,
    onStatus: (connected: boolean) => void
  ): Promise<void>;
}
