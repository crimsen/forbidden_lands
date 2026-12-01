/** Zugriff auf den Cloud-Sync; die Infrastruktur liefert die Implementierung. */

export interface SyncStatus {
  configured: boolean;
  /** Serveradresse ohne Secret. */
  url: string;
}

export interface SyncConflict {
  characterId: string;
  name: string;
  /** Lokaler Zustand (JSON) für den Vergleich. */
  local: string;
  /** Serverzustand (JSON) für den Vergleich. */
  remote: string;
  /** Lokaler Änderungsstand (Zeitstempel). */
  localUpdated: number;
  /** Server-Revision des Gegenstands. */
  remoteRev: number;
}

export interface SyncReport {
  pulled: number;
  pushed: number;
  conflicts: SyncConflict[];
}

/** Welche Seite eines Konflikts gewinnt. */
export type SyncDecision = "local" | "remote";

export interface SyncRepository {
  /** Speichert Adresse und Secret des Servers. */
  configure(url: string, secret: string): Promise<void>;
  /** Ob und mit welcher Adresse der Sync eingerichtet ist. */
  status(): Promise<SyncStatus>;
  /** Gleicht den lokalen Bestand mit dem Server ab. */
  now(): Promise<SyncReport>;
  /** Löst einen Konflikt für einen Charakter auf. */
  resolve(characterId: string, decision: SyncDecision): Promise<SyncReport>;
}
