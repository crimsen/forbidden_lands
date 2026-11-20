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

/** Zugriff auf die Bridge; die Infrastruktur liefert die Implementierung. */
export interface BridgeRepository {
  status(): Promise<boolean>;
  roll(notation: string, label: string): Promise<string>;
  listen(
    onMessage: (message: BridgeMessage) => void,
    onStatus: (connected: boolean) => void
  ): Promise<void>;
}
