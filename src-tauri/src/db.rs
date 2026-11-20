//! Datenbankzugriff über SeaORM — der einzige Ort im Projekt mit Datenbankcode.
//!
//! Das Frontend kennt keine Datenbank; es ruft ausschließlich die Commands in
//! `commands.rs` auf. `id`, `seq`, `device_id` und `created_at` entstehen hier.

use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use sea_orm::{
    ActiveModelTrait, ColumnTrait, Database, DatabaseConnection, DbErr,
    EntityTrait, QueryFilter, QueryOrder, Set,
};

use crate::entity::{character_picture, meta, revision, ruleset_revision};
use crate::migration::{Migrator, MigratorTrait};
use crate::model::{CharacterState, Ruleset, RulesetRevision};

/// Geteilte Verbindung zur Datenbank (als Tauri-State verwaltet).
pub struct Db {
    pub db: DatabaseConnection,
}

/// Öffnet (bzw. erstellt) die Datenbank und zieht ausstehende Migrationen nach.
pub async fn connect(path: &Path) -> Result<DatabaseConnection, DbErr> {
    let url = format!("sqlite://{}?mode=rwc", path.display());
    let db = Database::connect(url).await?;
    Migrator::up(&db, None).await?;
    Ok(db)
}

/// Liest einen meta-Wert oder legt ihn einmalig als neue UUID an.
pub async fn meta_get_or_create(
    db: &DatabaseConnection,
    key: &str,
) -> Result<String, String> {
    if let Some(row) = meta::Entity::find_by_id(key.to_owned())
        .one(db)
        .await
        .map_err(|error| error.to_string())?
    {
        return Ok(row.value);
    }

    let id = uuid::Uuid::new_v4().to_string();
    meta::ActiveModel {
        key: Set(key.to_owned()),
        value: Set(id.clone()),
    }
    .insert(db)
    .await
    .map_err(|error| error.to_string())?;
    Ok(id)
}

pub async fn load_character(
    db: &DatabaseConnection,
    character_id: &str,
) -> Result<Option<CharacterState>, String> {
    let row = latest_revision(db, character_id).await?;

    row.map(|model| {
        serde_json::from_str(&model.payload).map_err(|error| error.to_string())
    })
    .transpose()
}

pub async fn append_character_revision(
    db: &DatabaseConnection,
    device_id: &str,
    character_id: &str,
    ruleset_revision_id: Option<&str>,
    state: &CharacterState,
) -> Result<(), String> {
    let seq = latest_revision(db, character_id)
        .await?
        .map(|model| model.seq + 1)
        .unwrap_or(1);
    let payload =
        serde_json::to_string(state).map_err(|error| error.to_string())?;

    revision::ActiveModel {
        id: Set(uuid::Uuid::new_v4().to_string()),
        character_id: Set(character_id.to_owned()),
        seq: Set(seq),
        device_id: Set(device_id.to_owned()),
        ruleset_revision_id: Set(ruleset_revision_id.map(str::to_owned)),
        created_at: Set(now_millis()),
        payload: Set(payload),
    }
    .insert(db)
    .await
    .map_err(|error| error.to_string())?;
    Ok(())
}

async fn latest_revision(
    db: &DatabaseConnection,
    character_id: &str,
) -> Result<Option<revision::Model>, String> {
    revision::Entity::find()
        .filter(revision::Column::CharacterId.eq(character_id))
        .order_by_desc(revision::Column::Seq)
        .one(db)
        .await
        .map_err(|error| error.to_string())
}

pub async fn load_ruleset(
    db: &DatabaseConnection,
) -> Result<Option<RulesetRevision>, String> {
    let row = latest_ruleset_revision(db).await?;

    match row {
        Some(model) => {
            let ruleset = serde_json::from_str(&model.payload)
                .map_err(|error| error.to_string())?;
            Ok(Some(RulesetRevision {
                id: model.id,
                ruleset,
            }))
        }
        None => Ok(None),
    }
}

pub async fn append_ruleset_revision(
    db: &DatabaseConnection,
    device_id: &str,
    ruleset: &Ruleset,
) -> Result<String, String> {
    let seq = latest_ruleset_revision(db)
        .await?
        .map(|model| model.seq + 1)
        .unwrap_or(1);

    let id = uuid::Uuid::new_v4().to_string();
    let payload =
        serde_json::to_string(ruleset).map_err(|error| error.to_string())?;

    ruleset_revision::ActiveModel {
        id: Set(id.clone()),
        seq: Set(seq),
        device_id: Set(device_id.to_owned()),
        created_at: Set(now_millis()),
        payload: Set(payload),
    }
    .insert(db)
    .await
    .map_err(|error| error.to_string())?;
    Ok(id)
}

async fn latest_ruleset_revision(
    db: &DatabaseConnection,
) -> Result<Option<ruleset_revision::Model>, String> {
    ruleset_revision::Entity::find()
        .order_by_desc(ruleset_revision::Column::Seq)
        .one(db)
        .await
        .map_err(|error| error.to_string())
}

pub async fn load_picture(
    db: &DatabaseConnection,
    character_id: &str,
) -> Result<Option<String>, String> {
    character_picture::Entity::find_by_id(character_id.to_owned())
        .one(db)
        .await
        .map_err(|error| error.to_string())
        .map(|row| row.map(|model| model.data))
}

/// Speichert das Bild oder löscht es (`None`), wenn keines gesetzt ist.
pub async fn save_picture(
    db: &DatabaseConnection,
    character_id: &str,
    data: Option<&str>,
) -> Result<(), String> {
    character_picture::Entity::delete_by_id(character_id.to_owned())
        .exec(db)
        .await
        .map_err(|error| error.to_string())?;

    if let Some(data) = data {
        character_picture::ActiveModel {
            character_id: Set(character_id.to_owned()),
            data: Set(data.to_owned()),
        }
        .insert(db)
        .await
        .map_err(|error| error.to_string())?;
    }
    Ok(())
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

    use sea_orm::ConnectOptions;

    use super::*;
    use crate::model::{Appearance, GearEntry, GearSet, Money, Weapon};

    async fn memory_db() -> DatabaseConnection {
        // Eine In-Memory-DB lebt pro Verbindung, daher genau eine zulassen.
        let mut options = ConnectOptions::new("sqlite::memory:".to_owned());
        options.max_connections(1);
        let db = Database::connect(options).await.expect("in-memory sqlite");
        Migrator::up(&db, None).await.expect("migrations");
        db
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
            seed_version: 1,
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
    async fn picture_round_trips_and_clears() {
        let db = memory_db().await;
        assert!(load_picture(&db, "c1").await.unwrap().is_none());

        save_picture(&db, "c1", Some("data:image/png;base64,AAAA"))
            .await
            .unwrap();
        assert_eq!(
            load_picture(&db, "c1").await.unwrap(),
            Some("data:image/png;base64,AAAA".to_string())
        );

        save_picture(&db, "c1", None).await.unwrap();
        assert!(load_picture(&db, "c1").await.unwrap().is_none());
    }

    #[test]
    fn ruleset_payload_without_new_fields_still_loads() {
        let json = r#"{
            "weapons": [], "armor": [], "items": [], "consumables": [],
            "animals": [], "talents": [], "spells": [], "spellDisciplines": [],
            "skills": [], "kinOptions": [], "professionOptions": []
        }"#;

        let ruleset: Ruleset = serde_json::from_str(json).unwrap();

        assert_eq!(ruleset.seed_version, 0);
        assert!(ruleset.attributes.is_empty());
    }

    #[tokio::test]
    async fn meta_ids_are_stable() {
        let db = memory_db().await;

        let first = meta_get_or_create(&db, "device_id").await.unwrap();
        let second = meta_get_or_create(&db, "device_id").await.unwrap();

        assert_eq!(first, second);
        assert!(!first.is_empty());
    }

    #[tokio::test]
    async fn character_revisions_round_trip_per_character() {
        let db = memory_db().await;
        assert!(load_character(&db, "c1").await.unwrap().is_none());

        append_character_revision(&db, "dev", "c1", None, &character("A"))
            .await
            .unwrap();
        append_character_revision(
            &db,
            "dev",
            "c1",
            Some("rev-1"),
            &character("B"),
        )
        .await
        .unwrap();
        append_character_revision(&db, "dev", "c2", None, &character("C"))
            .await
            .unwrap();

        let loaded = load_character(&db, "c1").await.unwrap().unwrap();
        assert_eq!(loaded.name, "B");
        assert_eq!(loaded.character_gear.weapons[0].data.name, "Schwert");
        assert_eq!(load_character(&db, "c2").await.unwrap().unwrap().name, "C");

        let stored = revision::Entity::find()
            .filter(revision::Column::CharacterId.eq("c1"))
            .all(&db)
            .await
            .unwrap();
        assert_eq!(stored.len(), 2);
    }

    #[tokio::test]
    async fn ruleset_revisions_round_trip() {
        let db = memory_db().await;
        assert!(load_ruleset(&db).await.unwrap().is_none());

        let id = append_ruleset_revision(&db, "dev", &ruleset())
            .await
            .unwrap();

        let stored = load_ruleset(&db).await.unwrap().unwrap();
        assert_eq!(stored.id, id);
        assert_eq!(stored.ruleset.consumables, vec!["Nahrung".to_string()]);
    }
}
