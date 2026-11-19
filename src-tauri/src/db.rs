//! SQLite-Zugriff über `sqlx` — der einzige Ort im Projekt mit SQL.
//!
//! Das Frontend kennt kein SQL; es ruft ausschließlich die Commands in
//! `commands.rs` auf. `id`, `seq`, `device_id` und `created_at` entstehen hier.

use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use sqlx::sqlite::{SqliteConnectOptions, SqlitePool, SqlitePoolOptions};

use crate::model::{CharacterState, Ruleset, RulesetRevision};

/// Geteilte Verbindung zur Datenbank (als Tauri-State verwaltet).
pub struct Db {
    pub pool: SqlitePool,
}

/// Öffnet (bzw. erstellt) die Datenbank und legt das Schema an.
pub async fn connect(path: &Path) -> Result<SqlitePool, sqlx::Error> {
    let options = SqliteConnectOptions::new()
        .filename(path)
        .create_if_missing(true);
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(options)
        .await?;
    init_schema(&pool).await?;
    Ok(pool)
}

async fn init_schema(pool: &SqlitePool) -> Result<(), sqlx::Error> {
    sqlx::query("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        .execute(pool)
        .await?;
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS revision (
            id TEXT PRIMARY KEY,
            character_id TEXT NOT NULL,
            seq INTEGER NOT NULL,
            device_id TEXT NOT NULL,
            ruleset_revision_id TEXT,
            created_at INTEGER NOT NULL,
            payload TEXT NOT NULL,
            UNIQUE (character_id, seq)
        )",
    )
    .execute(pool)
    .await?;
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS ruleset_revision (
            id TEXT PRIMARY KEY,
            seq INTEGER NOT NULL UNIQUE,
            device_id TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            payload TEXT NOT NULL
        )",
    )
    .execute(pool)
    .await?;
    Ok(())
}

/// Liest einen meta-Wert oder legt ihn einmalig als neue UUID an.
pub async fn meta_get_or_create(
    pool: &SqlitePool,
    key: &str,
) -> Result<String, String> {
    let existing: Option<(String,)> =
        sqlx::query_as("SELECT value FROM meta WHERE key = ?")
            .bind(key)
            .fetch_optional(pool)
            .await
            .map_err(|error| error.to_string())?;
    if let Some((value,)) = existing {
        return Ok(value);
    }

    let id = uuid::Uuid::new_v4().to_string();
    sqlx::query(
        "INSERT INTO meta (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .bind(key)
    .bind(&id)
    .execute(pool)
    .await
    .map_err(|error| error.to_string())?;
    Ok(id)
}

pub async fn load_character(
    pool: &SqlitePool,
    character_id: &str,
) -> Result<Option<CharacterState>, String> {
    let row: Option<(String,)> = sqlx::query_as(
        "SELECT payload FROM revision WHERE character_id = ? ORDER BY seq DESC LIMIT 1",
    )
    .bind(character_id)
    .fetch_optional(pool)
    .await
    .map_err(|error| error.to_string())?;

    row.map(|(payload,)| {
        serde_json::from_str(&payload).map_err(|error| error.to_string())
    })
    .transpose()
}

pub async fn append_character_revision(
    pool: &SqlitePool,
    device_id: &str,
    character_id: &str,
    ruleset_revision_id: Option<&str>,
    state: &CharacterState,
) -> Result<(), String> {
    let (next_seq,): (i64,) = sqlx::query_as(
        "SELECT COALESCE(MAX(seq), 0) + 1 FROM revision WHERE character_id = ?",
    )
    .bind(character_id)
    .fetch_one(pool)
    .await
    .map_err(|error| error.to_string())?;

    let payload =
        serde_json::to_string(state).map_err(|error| error.to_string())?;

    sqlx::query(
        "INSERT INTO revision
            (id, character_id, seq, device_id, ruleset_revision_id, created_at, payload)
         VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(uuid::Uuid::new_v4().to_string())
    .bind(character_id)
    .bind(next_seq)
    .bind(device_id)
    .bind(ruleset_revision_id)
    .bind(now_millis())
    .bind(payload)
    .execute(pool)
    .await
    .map_err(|error| error.to_string())?;
    Ok(())
}

pub async fn load_ruleset(
    pool: &SqlitePool,
) -> Result<Option<RulesetRevision>, String> {
    let row: Option<(String, String)> = sqlx::query_as(
        "SELECT id, payload FROM ruleset_revision ORDER BY seq DESC LIMIT 1",
    )
    .fetch_optional(pool)
    .await
    .map_err(|error| error.to_string())?;

    match row {
        Some((id, payload)) => {
            let ruleset = serde_json::from_str(&payload)
                .map_err(|error| error.to_string())?;
            Ok(Some(RulesetRevision { id, ruleset }))
        }
        None => Ok(None),
    }
}

pub async fn append_ruleset_revision(
    pool: &SqlitePool,
    device_id: &str,
    ruleset: &Ruleset,
) -> Result<String, String> {
    let (next_seq,): (i64,) = sqlx::query_as(
        "SELECT COALESCE(MAX(seq), 0) + 1 FROM ruleset_revision",
    )
    .fetch_one(pool)
    .await
    .map_err(|error| error.to_string())?;

    let id = uuid::Uuid::new_v4().to_string();
    let payload =
        serde_json::to_string(ruleset).map_err(|error| error.to_string())?;

    sqlx::query(
        "INSERT INTO ruleset_revision (id, seq, device_id, created_at, payload)
         VALUES (?, ?, ?, ?, ?)",
    )
    .bind(&id)
    .bind(next_seq)
    .bind(device_id)
    .bind(now_millis())
    .bind(payload)
    .execute(pool)
    .await
    .map_err(|error| error.to_string())?;
    Ok(id)
}

fn now_millis() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis() as i64)
        .unwrap_or(0)
}
