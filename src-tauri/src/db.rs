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

#[cfg(test)]
mod tests {
    use std::collections::HashMap;

    use super::*;
    use crate::model::{Appearance, GearEntry, GearSet, Money, Weapon};

    async fn memory_pool() -> SqlitePool {
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .expect("in-memory sqlite");
        init_schema(&pool).await.expect("schema");
        pool
    }

    fn character(name: &str) -> CharacterState {
        CharacterState {
            name: name.to_string(),
            profession: String::new(),
            kin: String::new(),
            attributes: HashMap::new(),
            appearance: Appearance {
                face: String::new(),
                body: String::new(),
                clothing: String::new(),
            },
            picture: None,
            skills: vec![],
            xp: 0,
            advanced_mode: false,
            talents: vec![],
            character_gear: GearSet {
                weapons: vec![GearEntry {
                    id: "w1".to_string(),
                    equipped: true,
                    data: Weapon {
                        name: "Schwert".to_string(),
                        grip: "1H".to_string(),
                        bonus: "+2".to_string(),
                        damage: 2,
                        range: "Arm".to_string(),
                        properties: String::new(),
                        weight: "Normal".to_string(),
                        price: Some(10),
                        notes: String::new(),
                    },
                }],
                armor: vec![],
                consumables: vec![],
                items: vec![],
            },
            mounts: vec![],
            willpower: 0,
            spellbook: vec![],
            notes: String::new(),
            money: Money {
                gold: 0,
                silver: 0,
                copper: 0,
            },
        }
    }

    fn ruleset() -> Ruleset {
        Ruleset {
            attributes: vec!["Stärke".to_string()],
            weapons: vec![],
            armor: vec![],
            items: vec![],
            consumables: vec!["Nahrung".to_string()],
            animals: vec![],
            talents: vec![],
            spells: vec![],
            spell_disciplines: vec![],
            skills: vec![],
            kin_options: vec!["Menschen".to_string()],
            profession_options: vec![],
        }
    }

    #[tokio::test]
    async fn meta_ids_are_stable() {
        let pool = memory_pool().await;

        let first = meta_get_or_create(&pool, "device_id").await.unwrap();
        let second = meta_get_or_create(&pool, "device_id").await.unwrap();

        assert_eq!(first, second);
        assert!(!first.is_empty());
    }

    #[tokio::test]
    async fn character_revisions_round_trip_per_character() {
        let pool = memory_pool().await;
        assert!(load_character(&pool, "c1").await.unwrap().is_none());

        append_character_revision(&pool, "dev", "c1", None, &character("A"))
            .await
            .unwrap();
        append_character_revision(
            &pool,
            "dev",
            "c1",
            Some("rev-1"),
            &character("B"),
        )
        .await
        .unwrap();
        append_character_revision(&pool, "dev", "c2", None, &character("C"))
            .await
            .unwrap();

        let loaded = load_character(&pool, "c1").await.unwrap().unwrap();
        assert_eq!(loaded.name, "B");
        assert_eq!(loaded.character_gear.weapons[0].data.name, "Schwert");
        assert_eq!(
            load_character(&pool, "c2").await.unwrap().unwrap().name,
            "C"
        );

        let (count,): (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM revision WHERE character_id = ?",
        )
        .bind("c1")
        .fetch_one(&pool)
        .await
        .unwrap();
        assert_eq!(count, 2);
    }

    #[tokio::test]
    async fn ruleset_revisions_round_trip() {
        let pool = memory_pool().await;
        assert!(load_ruleset(&pool).await.unwrap().is_none());

        let id = append_ruleset_revision(&pool, "dev", &ruleset())
            .await
            .unwrap();

        let stored = load_ruleset(&pool).await.unwrap().unwrap();
        assert_eq!(stored.id, id);
        assert_eq!(stored.ruleset.consumables, vec!["Nahrung".to_string()]);
    }
}
