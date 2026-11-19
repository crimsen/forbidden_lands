import Database from "@tauri-apps/plugin-sql";
import type { CharacterRepository, CharacterState } from "@/model/character";
import type { Ruleset, RulesetRepository } from "@/model/ruleset";

const DB_URL = "sqlite:forbidden-lands.db";

const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

/** Legt alle Tabellen an, falls sie noch nicht existieren. */
export const initSchema = async (db: Database): Promise<void> => {
  await db.execute(
    "CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)"
  );
  await db.execute(
    `CREATE TABLE IF NOT EXISTS revision (
      id TEXT PRIMARY KEY,
      character_id TEXT NOT NULL,
      seq INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      ruleset_revision_id TEXT,
      created_at TEXT NOT NULL,
      payload TEXT NOT NULL,
      UNIQUE (character_id, seq)
    )`
  );
  await db.execute(
    `CREATE TABLE IF NOT EXISTS ruleset_revision (
      id TEXT PRIMARY KEY,
      seq INTEGER NOT NULL UNIQUE,
      device_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      payload TEXT NOT NULL
    )`
  );
};

export const openDatabase = async (): Promise<Database> => {
  const db = await Database.load(DB_URL);
  await initSchema(db);
  return db;
};

const readMeta = async (db: Database, key: string): Promise<string | null> => {
  const rows = await db.select<{ value: string }[]>(
    "SELECT value FROM meta WHERE key = $1",
    [key]
  );
  return rows[0]?.value ?? null;
};

/** Liest einen meta-Wert oder legt ihn einmalig als neue UUID an. */
export const stableId = async (db: Database, key: string): Promise<string> => {
  const existing = await readMeta(db, key);
  if (existing) return existing;
  const id = uuid();
  await db.execute(
    "INSERT INTO meta (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [key, id]
  );
  return id;
};

const nextSeq = async (
  db: Database,
  table: string,
  column?: string,
  value?: string
): Promise<number> => {
  const where = column ? ` WHERE ${column} = $1` : "";
  const rows = await db.select<{ next: number }[]>(
    `SELECT COALESCE(MAX(seq), 0) + 1 AS next FROM ${table}${where}`,
    value === undefined ? [] : [value]
  );
  return rows[0]?.next ?? 1;
};

export const createSqliteCharacterRepository = (
  db: Database,
  deviceId: string,
  rulesetRevisionId: string | null
): CharacterRepository => ({
  async load(characterId) {
    const rows = await db.select<{ payload: string }[]>(
      "SELECT payload FROM revision WHERE character_id = $1 ORDER BY seq DESC LIMIT 1",
      [characterId]
    );
    const row = rows[0];
    return row ? (JSON.parse(row.payload) as CharacterState) : null;
  },
  async append(characterId, state) {
    const seq = await nextSeq(db, "revision", "character_id", characterId);
    await db.execute(
      `INSERT INTO revision
        (id, character_id, seq, device_id, ruleset_revision_id, created_at, payload)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        uuid(),
        characterId,
        seq,
        deviceId,
        rulesetRevisionId,
        now(),
        JSON.stringify(state)
      ]
    );
  }
});

export const createSqliteRulesetRepository = (
  db: Database,
  deviceId: string
): RulesetRepository => ({
  async load() {
    const rows = await db.select<{ id: string; payload: string }[]>(
      "SELECT id, payload FROM ruleset_revision ORDER BY seq DESC LIMIT 1"
    );
    const row = rows[0];
    return row
      ? { id: row.id, ruleset: JSON.parse(row.payload) as Ruleset }
      : null;
  },
  async append(ruleset) {
    const seq = await nextSeq(db, "ruleset_revision");
    const id = uuid();
    await db.execute(
      `INSERT INTO ruleset_revision (id, seq, device_id, created_at, payload)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, seq, deviceId, now(), JSON.stringify(ruleset)]
    );
    return id;
  }
});
