//! Datenbankzugriff über SeaORM — der einzige Ort im Projekt mit Datenbankcode.
//!
//! Das Frontend kennt keine Datenbank; es ruft ausschließlich die Commands in
//! `commands.rs` auf. `id`, `seq`, `device_id` und `created_at` entstehen hier.

use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use sea_orm::{
    ActiveModelTrait, ColumnTrait, Database, DatabaseConnection, DbErr,
    EntityTrait, QueryFilter, QueryOrder, Set,
};

use crate::entity::{
    character, character_picture, meta, revision, ruleset_revision, settings,
};
use crate::migration::{Migrator, MigratorTrait};
use crate::model::{
    CharacterState, CharacterSummary, Ruleset, RulesetRevision,
};

/// Datei, die eine portable Installation neben der Exe/AppImage markiert.
const PORTABLE_MARKER: &str = "portable";

/// Basis einer portablen Installation: neben der AppImage-Datei bzw. der Exe.
pub(crate) fn portable_base() -> Option<PathBuf> {
    std::env::var_os("APPIMAGE")
        .map(PathBuf::from)
        .and_then(|path| path.parent().map(Path::to_path_buf))
        .or_else(|| {
            std::env::current_exe()
                .ok()
                .and_then(|path| path.parent().map(Path::to_path_buf))
        })
}

/// Wählt das Datenverzeichnis: explizit, portabel neben der App oder AppData.
pub(crate) fn resolve_data_dir(
    explicit: Option<PathBuf>,
    portable_base: Option<PathBuf>,
    fallback: PathBuf,
) -> PathBuf {
    if let Some(dir) = explicit {
        return dir;
    }
    if let Some(base) = portable_base {
        if base.join(PORTABLE_MARKER).exists() {
            return base.join("data");
        }
    }
    fallback
}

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
    match load_character_payload(db, character_id).await? {
        Some(payload) => serde_json::from_str(&payload)
            .map(Some)
            .map_err(|error| error.to_string()),
        None => Ok(None),
    }
}

/// Roher Zustand des neuesten Snapshots (ohne Neu-Serialisierung).
///
/// Für den Cloud-Sync: so bleiben unbekannte Felder erhalten.
pub async fn load_character_payload(
    db: &DatabaseConnection,
    character_id: &str,
) -> Result<Option<String>, String> {
    Ok(latest_revision(db, character_id).await?.map(|model| model.payload))
}

pub async fn append_character_revision(
    db: &DatabaseConnection,
    device_id: &str,
    character_id: &str,
    ruleset_revision_id: Option<&str>,
    state: &CharacterState,
) -> Result<(), String> {
    let payload =
        serde_json::to_string(state).map_err(|error| error.to_string())?;
    append_character_payload(
        db,
        device_id,
        character_id,
        ruleset_revision_id,
        &state.name,
        &payload,
    )
    .await
}

/// Hängt eine Revision mit bereits serialisiertem Zustand an (Cloud-Sync).
pub async fn append_character_payload(
    db: &DatabaseConnection,
    device_id: &str,
    character_id: &str,
    ruleset_revision_id: Option<&str>,
    name: &str,
    payload: &str,
) -> Result<(), String> {
    let seq = latest_revision(db, character_id)
        .await?
        .map(|model| model.seq + 1)
        .unwrap_or(1);

    revision::ActiveModel {
        id: Set(uuid::Uuid::new_v4().to_string()),
        character_id: Set(character_id.to_owned()),
        seq: Set(seq),
        device_id: Set(device_id.to_owned()),
        ruleset_revision_id: Set(ruleset_revision_id.map(str::to_owned)),
        created_at: Set(now_millis()),
        payload: Set(payload.to_owned()),
    }
    .insert(db)
    .await
    .map_err(|error| error.to_string())?;

    upsert_character(db, character_id, name).await?;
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

/// Legt den Charakter-Kopfeintrag an oder aktualisiert Name und Zeitstempel.
async fn upsert_character(
    db: &DatabaseConnection,
    character_id: &str,
    name: &str,
) -> Result<(), String> {
    match character::Entity::find_by_id(character_id.to_owned())
        .one(db)
        .await
        .map_err(|error| error.to_string())?
    {
        Some(row) => {
            let mut active: character::ActiveModel = row.into();
            // Ein leerer Name im Snapshot darf den Listennamen nicht löschen.
            if !name.is_empty() {
                active.name = Set(name.to_owned());
            }
            active.updated_at = Set(now_millis());
            active.update(db).await.map_err(|error| error.to_string())?;
        }
        None => {
            let now = now_millis();
            character::ActiveModel {
                id: Set(character_id.to_owned()),
                name: Set(name.to_owned()),
                created_at: Set(now),
                updated_at: Set(now),
                deleted_at: Set(None),
            }
            .insert(db)
            .await
            .map_err(|error| error.to_string())?;
        }
    }
    Ok(())
}

/// Alle nicht gelöschten Charaktere, zuletzt geändert zuerst.
pub async fn list_characters(
    db: &DatabaseConnection,
) -> Result<Vec<CharacterSummary>, String> {
    let rows = character::Entity::find()
        .filter(character::Column::DeletedAt.is_null())
        .order_by_desc(character::Column::UpdatedAt)
        .all(db)
        .await
        .map_err(|error| error.to_string())?;

    Ok(rows
        .into_iter()
        .map(|row| CharacterSummary {
            id: row.id,
            name: row.name,
            updated_at: row.updated_at,
        })
        .collect())
}

/// Legt einen neuen, leeren Charakter an und liefert dessen ID.
pub async fn create_character(
    db: &DatabaseConnection,
    name: &str,
) -> Result<String, String> {
    let id = uuid::Uuid::new_v4().to_string();
    let now = now_millis();
    character::ActiveModel {
        id: Set(id.clone()),
        name: Set(name.to_owned()),
        created_at: Set(now),
        updated_at: Set(now),
        deleted_at: Set(None),
    }
    .insert(db)
    .await
    .map_err(|error| error.to_string())?;
    Ok(id)
}

/// Sorgt dafür, dass ein Charakter einen Listeneintrag hat (z. B. nach einem Upgrade).
pub async fn ensure_character(
    db: &DatabaseConnection,
    character_id: &str,
    name: &str,
) -> Result<(), String> {
    let existing = character::Entity::find_by_id(character_id.to_owned())
        .one(db)
        .await
        .map_err(|error| error.to_string())?;
    if existing.is_none() {
        let now = now_millis();
        character::ActiveModel {
            id: Set(character_id.to_owned()),
            name: Set(name.to_owned()),
            created_at: Set(now),
            updated_at: Set(now),
            deleted_at: Set(None),
        }
        .insert(db)
        .await
        .map_err(|error| error.to_string())?;
    }
    Ok(())
}

/// Soft-Delete: verschwindet aus der Liste, die Revisionen bleiben erhalten.
pub async fn delete_character(
    db: &DatabaseConnection,
    character_id: &str,
) -> Result<(), String> {
    if let Some(row) = character::Entity::find_by_id(character_id.to_owned())
        .one(db)
        .await
        .map_err(|error| error.to_string())?
    {
        let mut active: character::ActiveModel = row.into();
        active.deleted_at = Set(Some(now_millis()));
        active.update(db).await.map_err(|error| error.to_string())?;
    }
    Ok(())
}

/// Merkt sich den zuletzt geöffneten Charakter.
pub async fn remember_character(
    db: &DatabaseConnection,
    character_id: &str,
) -> Result<(), String> {
    meta_set(db, "current_character_id", character_id).await
}

/// Setzt einen meta-Wert (überschreibt einen vorhandenen).
pub async fn meta_set(
    db: &DatabaseConnection,
    key: &str,
    value: &str,
) -> Result<(), String> {
    meta::Entity::delete_by_id(key.to_owned())
        .exec(db)
        .await
        .map_err(|error| error.to_string())?;
    meta::ActiveModel {
        key: Set(key.to_owned()),
        value: Set(value.to_owned()),
    }
    .insert(db)
    .await
    .map_err(|error| error.to_string())?;
    Ok(())
}

/// Liest einen meta-Wert oder `None`.
pub async fn meta_get(
    db: &DatabaseConnection,
    key: &str,
) -> Result<Option<String>, String> {
    meta::Entity::find_by_id(key.to_owned())
        .one(db)
        .await
        .map_err(|error| error.to_string())
        .map(|row| row.map(|model| model.value))
}

/// Löscht einen meta-Wert (idempotent).
pub async fn meta_delete(
    db: &DatabaseConnection,
    key: &str,
) -> Result<(), String> {
    meta::Entity::delete_by_id(key.to_owned())
        .exec(db)
        .await
        .map_err(|error| error.to_string())?;
    Ok(())
}

/// Liest eine app-weite Einstellung (JSON) oder null.
pub async fn load_setting(
    db: &DatabaseConnection,
    key: &str,
) -> Result<Option<String>, String> {
    settings::Entity::find_by_id(key.to_owned())
        .one(db)
        .await
        .map_err(|error| error.to_string())
        .map(|row| row.map(|model| model.value))
}

/// Schreibt eine app-weite Einstellung (JSON).
pub async fn save_setting(
    db: &DatabaseConnection,
    key: &str,
    value: &str,
) -> Result<(), String> {
    settings::Entity::delete_by_id(key.to_owned())
        .exec(db)
        .await
        .map_err(|error| error.to_string())?;

    settings::ActiveModel {
        key: Set(key.to_owned()),
        value: Set(value.to_owned()),
    }
    .insert(db)
    .await
    .map_err(|error| error.to_string())?;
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
    use crate::model::{
        Appearance, GearEntry, GearSet, Money, Talent, TalentLevel, Weapon,
    };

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
            pride: "Stolz".to_string(),
            dark_secret: "Dunkles Geheimnis".to_string(),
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
            reputation: 3,
            natural_armor: 0,
            spellbook: vec![],
            notes: String::new(),
            money: Money {
                gold: 0,
                silver: 0,
                copper: 0,
            },
            critical_injury: String::new(),
            active_states: vec![],
            collapsed_panels: vec![],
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
            talents: vec![Talent {
                name: "Speerkämpfer".to_string(),
                category: "general".to_string(),
                requirement: None,
                magical: None,
                levels: vec![TalentLevel {
                    level: 3,
                    effect: "W8-Artefaktwürfel".to_string(),
                    artifact: Some(8),
                }],
            }],
            spells: vec![],
            spell_disciplines: vec![],
            states: vec![],
            skills: vec![],
            kin_options: vec!["Menschen".to_string()],
            profession_options: vec![],
        }
    }

    #[tokio::test]
    async fn characters_are_listed_updated_and_soft_deleted() {
        let db = memory_db().await;

        let first = create_character(&db, "Erster").await.unwrap();
        let second = create_character(&db, "Zweiter").await.unwrap();

        append_character_revision(
            &db,
            "dev",
            &first,
            None,
            &character("Erster (neu)"),
        )
        .await
        .unwrap();

        let listed = list_characters(&db).await.unwrap();
        assert_eq!(listed.len(), 2);
        assert_eq!(
            listed.iter().find(|row| row.id == first).unwrap().name,
            "Erster (neu)"
        );

        delete_character(&db, &second).await.unwrap();

        let listed = list_characters(&db).await.unwrap();
        assert_eq!(listed.len(), 1);
        assert_eq!(listed[0].id, first);
    }

    #[tokio::test]
    async fn ensure_character_is_idempotent() {
        let db = memory_db().await;

        ensure_character(&db, "c1", "Name").await.unwrap();
        ensure_character(&db, "c1", "Anderer").await.unwrap();

        let listed = list_characters(&db).await.unwrap();
        assert_eq!(listed.len(), 1);
        assert_eq!(listed[0].name, "Name");
    }

    #[tokio::test]
    async fn remember_character_updates_the_meta_pointer() {
        let db = memory_db().await;

        remember_character(&db, "c9").await.unwrap();

        assert_eq!(
            meta_get_or_create(&db, "current_character_id")
                .await
                .unwrap(),
            "c9"
        );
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
    fn character_payload_without_new_fields_still_loads() {
        let json = r#"{
            "name": "Alt", "profession": "", "kin": "",
            "attributes": {},
            "appearance": { "face": "", "body": "", "clothing": "" },
            "skills": [], "xp": 0, "advancedMode": false, "talents": [],
            "characterGear": { "weapons": [], "armor": [], "consumables": [], "items": [] },
            "mounts": [], "willpower": 0, "spellbook": [], "notes": "",
            "money": { "gold": 0, "silver": 0, "copper": 0 }
        }"#;

        let state: CharacterState = serde_json::from_str(json).unwrap();

        assert_eq!(state.name, "Alt");
        assert_eq!(state.pride, "");
        assert_eq!(state.dark_secret, "");
        assert_eq!(state.reputation, 0);
        assert_eq!(state.critical_injury, "");
        assert!(state.active_states.is_empty());
        assert!(state.collapsed_panels.is_empty());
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
        assert!(ruleset.states.is_empty());
    }

    #[test]
    fn gear_without_rarity_still_loads() {
        let json = r#"{
            "weapons": [], "armor": [],
            "items": [{ "name": "Seil", "weight": "Normal", "quantity": 1,
                        "price": "2 Silber", "description": "" }],
            "consumables": [], "animals": [], "talents": [], "spells": [],
            "spellDisciplines": [], "skills": [], "kinOptions": [],
            "professionOptions": []
        }"#;

        let ruleset: Ruleset = serde_json::from_str(json).unwrap();

        assert_eq!(ruleset.items[0].rarity, None);
    }

    #[tokio::test]
    async fn settings_round_trip() {
        let db = memory_db().await;
        assert!(load_setting(&db, "layout").await.unwrap().is_none());

        save_setting(&db, "layout", r#"[{"id":"attributes","span":4}]"#)
            .await
            .unwrap();
        assert_eq!(
            load_setting(&db, "layout").await.unwrap(),
            Some(r#"[{"id":"attributes","span":4}]"#.to_string())
        );

        save_setting(&db, "layout", "[]").await.unwrap();
        assert_eq!(
            load_setting(&db, "layout").await.unwrap(),
            Some("[]".to_string())
        );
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
        assert_eq!(loaded.pride, "Stolz");
        assert_eq!(loaded.dark_secret, "Dunkles Geheimnis");
        assert_eq!(loaded.reputation, 3);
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
        // Der Round-Trip darf das Artefaktwürfel-Feld nicht verlieren.
        assert_eq!(stored.ruleset.talents[0].levels[0].artifact, Some(8));
    }

    #[test]
    fn portable_marker_places_the_database_next_to_the_app() {
        let base = std::env::temp_dir()
            .join(format!("forbidden-lands-portable-{}", std::process::id()));
        std::fs::create_dir_all(&base).expect("temp dir");
        std::fs::write(base.join(PORTABLE_MARKER), "").expect("marker");

        let fallback = PathBuf::from("fallback");
        assert_eq!(
            resolve_data_dir(None, Some(base.clone()), fallback.clone()),
            base.join("data")
        );
        assert_eq!(
            resolve_data_dir(
                Some(PathBuf::from("explicit")),
                Some(base.clone()),
                fallback.clone()
            ),
            PathBuf::from("explicit")
        );

        std::fs::remove_file(base.join(PORTABLE_MARKER))
            .expect("remove marker");
        assert_eq!(
            resolve_data_dir(None, Some(base.clone()), fallback.clone()),
            fallback
        );
        assert_eq!(resolve_data_dir(None, None, fallback.clone()), fallback);

        std::fs::remove_dir_all(base).expect("cleanup");
    }
}
