/** Speicher für app-weite Einstellungen (Werte sind JSON). */
export interface SettingsRepository {
  load(key: string): Promise<string | null>;
  save(key: string, value: string): Promise<void>;
}
