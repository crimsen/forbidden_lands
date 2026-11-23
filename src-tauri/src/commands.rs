//! Tauri-Commands — die einzige Schnittstelle zwischen Frontend und Datenbank.
//!
//! Das Frontend ruft diese Commands über `invoke` auf und kennt kein SQL.

use tauri::State;

use crate::db::{self, Db};
use crate::model::{
    CharacterState, CharacterSummary, Ruleset, RulesetRevision,
};

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Session {
    pub device_id: String,
    pub character_id: String,
}

/// Liefert (und erzeugt bei Bedarf) die stabilen IDs dieses Geräts.
#[tauri::command]
pub async fn initialize(db: State<'_, Db>) -> Result<Session, String> {
    let device_id = db::meta_get_or_create(&db.db, "device_id").await?;
    let character_id =
        db::meta_get_or_create(&db.db, "current_character_id").await?;
    Ok(Session {
        device_id,
        character_id,
    })
}

#[tauri::command]
pub async fn load_character(
    db: State<'_, Db>,
    character_id: String,
) -> Result<Option<CharacterState>, String> {
    db::load_character(&db.db, &character_id).await
}

#[tauri::command]
pub async fn append_character_revision(
    db: State<'_, Db>,
    character_id: String,
    state: CharacterState,
    ruleset_revision_id: Option<String>,
) -> Result<(), String> {
    let device_id = db::meta_get_or_create(&db.db, "device_id").await?;
    db::append_character_revision(
        &db.db,
        &device_id,
        &character_id,
        ruleset_revision_id.as_deref(),
        &state,
    )
    .await
}

#[tauri::command]
pub async fn load_ruleset(
    db: State<'_, Db>,
) -> Result<Option<RulesetRevision>, String> {
    db::load_ruleset(&db.db).await
}

#[tauri::command]
pub async fn append_ruleset_revision(
    db: State<'_, Db>,
    ruleset: Ruleset,
) -> Result<String, String> {
    let device_id = db::meta_get_or_create(&db.db, "device_id").await?;
    db::append_ruleset_revision(&db.db, &device_id, &ruleset).await
}

#[tauri::command]
pub async fn load_picture(
    db: State<'_, Db>,
    character_id: String,
) -> Result<Option<String>, String> {
    db::load_picture(&db.db, &character_id).await
}

#[tauri::command]
pub async fn save_picture(
    db: State<'_, Db>,
    character_id: String,
    data: Option<String>,
) -> Result<(), String> {
    db::save_picture(&db.db, &character_id, data.as_deref()).await?;
    // Für den Cloud-Sync merken, dass das Bild lokal geändert wurde.
    crate::sync::mark_picture_dirty(&db.db, &character_id).await
}

#[tauri::command]
pub async fn list_characters(
    db: State<'_, Db>,
) -> Result<Vec<CharacterSummary>, String> {
    db::list_characters(&db.db).await
}

#[tauri::command]
pub async fn create_character(
    db: State<'_, Db>,
    name: String,
) -> Result<String, String> {
    db::create_character(&db.db, &name).await
}

#[tauri::command]
pub async fn ensure_character(
    db: State<'_, Db>,
    character_id: String,
    name: String,
) -> Result<(), String> {
    db::ensure_character(&db.db, &character_id, &name).await
}

#[tauri::command]
pub async fn delete_character(
    db: State<'_, Db>,
    character_id: String,
) -> Result<(), String> {
    db::delete_character(&db.db, &character_id).await
}

#[tauri::command]
pub async fn remember_character(
    db: State<'_, Db>,
    character_id: String,
) -> Result<(), String> {
    db::remember_character(&db.db, &character_id).await
}

#[tauri::command]
pub async fn load_setting(
    db: State<'_, Db>,
    key: String,
) -> Result<Option<String>, String> {
    db::load_setting(&db.db, &key).await
}

#[tauri::command]
pub async fn save_setting(
    db: State<'_, Db>,
    key: String,
    value: String,
) -> Result<(), String> {
    db::save_setting(&db.db, &key, &value).await
}

/// Schreibt Text in eine Datei. Der Pfad kommt aus dem Speichern-Dialog.
#[tauri::command]
pub async fn write_text_file(
    path: String,
    contents: String,
) -> Result<(), String> {
    std::fs::write(path, contents).map_err(|error| error.to_string())
}

/// Liest Text aus einer Datei. Der Pfad kommt aus dem Öffnen-Dialog.
#[tauri::command]
pub async fn read_text_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(path).map_err(|error| error.to_string())
}
