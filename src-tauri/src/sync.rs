//! Cloud-Sync zum forbidden-lands-server.
//!
//! Der Server ist schema-agnostisch: Er speichert den Charakterzustand als
//! opaken Text. Hier wird der lokale Bestand mit dem Serverstand abgeglichen.
//! Netzwerk und Secret bleiben in Rust, das Frontend sieht nur das Ergebnis.

use std::collections::{HashMap, HashSet};

use sea_orm::DatabaseConnection;
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::db::{self, Db};

const META_URL: &str = "sync_url";
const META_SECRET: &str = "sync_secret";
const SETTING_STATE: &str = "sync_state";
/// Merker, dass das Bild lokal geändert wurde (nur die Command-Schicht setzt ihn).
const META_PICTURE_DIRTY: &str = "sync_picture_dirty:";

// --- Drahtformat des Servers (camelCase) -----------------------------------

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RemoteSummary {
    id: String,
    name: String,
    rev: i64,
    deleted: bool,
    picture_rev: Option<i64>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RemoteRecord {
    name: String,
    rev: i64,
    payload: String,
    deleted: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RemotePicture {
    rev: i64,
    picture: String,
}

#[derive(Deserialize)]
struct RevResponse {
    rev: i64,
}

// --- Lokaler Abgleichstand -------------------------------------------------

#[derive(Default, Serialize, Deserialize)]
struct SyncState {
    characters: HashMap<String, Known>,
}

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Known {
    rev: i64,
    /// Lokaler Änderungsstand beim letzten Abgleich.
    local_updated_at: i64,
    /// Server-Revision des Bildes.
    picture_rev: i64,
}

// --- Ergebnisse für das Frontend -------------------------------------------

#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct SyncReport {
    pub pulled: u32,
    pub pushed: u32,
    pub conflicts: Vec<SyncConflict>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncConflict {
    pub character_id: String,
    pub name: String,
    /// Lokaler Zustand (opaker Payload) zum Vergleich.
    pub local: String,
    /// Serverzustand (opaker Payload) zum Vergleich.
    pub remote: String,
    /// Lokaler Änderungsstand (Datenbank-Zeitstempel).
    pub local_updated: i64,
    /// Server-Revision des Gegenstands.
    pub remote_rev: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncStatus {
    pub configured: bool,
    pub url: String,
}

/// Ergebnis eines Uploads von der Leitung.
enum Push {
    Saved(i64),
    Conflict,
}

// --- Commands --------------------------------------------------------------

/// Speichert Adresse und Secret des Servers.
#[tauri::command]
pub async fn sync_configure(
    db: State<'_, Db>,
    url: String,
    secret: String,
) -> Result<(), String> {
    let url = url.trim().trim_end_matches('/').to_string();
    let secret = secret.trim().to_string();
    if !(url.starts_with("http://") || url.starts_with("https://")) {
        return Err("Adresse muss mit http:// oder https:// beginnen.".into());
    }
    if secret.is_empty() {
        return Err("Secret darf nicht leer sein.".into());
    }
    db::meta_set(&db.db, META_URL, &url).await?;
    db::meta_set(&db.db, META_SECRET, &secret).await
}

/// Ob und welche Adresse eingerichtet ist (das Secret bleibt verborgen).
#[tauri::command]
pub async fn sync_status(db: State<'_, Db>) -> Result<SyncStatus, String> {
    let url = db::meta_get(&db.db, META_URL).await?.unwrap_or_default();
    let secret = db::meta_get(&db.db, META_SECRET).await?.unwrap_or_default();
    Ok(SyncStatus {
        configured: !url.is_empty() && !secret.is_empty(),
        url,
    })
}

/// Gleicht den lokalen Bestand mit dem Server ab.
#[tauri::command]
pub async fn sync_now(db: State<'_, Db>) -> Result<SyncReport, String> {
    run_sync(&db.db).await
}

/// Löst einen Konflikt für einen Charakter auf: `local` oder `remote`.
#[tauri::command]
pub async fn sync_resolve(
    db: State<'_, Db>,
    character_id: String,
    decision: String,
) -> Result<SyncReport, String> {
    match decision.as_str() {
        "local" => resolve_local(&db.db, &character_id).await,
        "remote" => resolve_remote(&db.db, &character_id).await,
        other => Err(format!("Unbekannte Entscheidung: {other}")),
    }
}

/// Vergleicht lokalen und Cloud-Stand eines Charakters (nur lesend).
#[tauri::command]
pub async fn sync_compare(
    db: State<'_, Db>,
    character_id: String,
) -> Result<SyncConflict, String> {
    let (url, secret) = config(&db.db).await?;
    let http = reqwest::Client::new();
    let known = db::list_characters(&db.db)
        .await?
        .into_iter()
        .find(|row| row.id == character_id);
    let local = db::load_character_payload(&db.db, &character_id)
        .await?
        .unwrap_or_default();
    let remote = get_character_opt(&http, &url, &secret, &character_id).await?;
    Ok(SyncConflict {
        character_id,
        name: known
            .as_ref()
            .map(|row| row.name.clone())
            .unwrap_or_default(),
        local,
        remote: remote
            .as_ref()
            .map(|r| r.payload.clone())
            .unwrap_or_default(),
        local_updated: known.as_ref().map(|row| row.updated_at).unwrap_or(0),
        remote_rev: remote.as_ref().map(|r| r.rev).unwrap_or(0),
    })
}

/// Merkt sich ein lokal geändertes Bild für den nächsten Abgleich.
pub async fn mark_picture_dirty(
    db: &DatabaseConnection,
    character_id: &str,
) -> Result<(), String> {
    db::meta_set(db, &dirty_key(character_id), "1").await
}

// --- Ablauf ----------------------------------------------------------------

/// Baut einen Konflikt mit beiden Ständen (lokal und Server) für den Vergleich.
async fn conflict_entry(
    conn: &DatabaseConnection,
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    character_id: &str,
    name: &str,
) -> Result<SyncConflict, String> {
    let local = db::load_character_payload(conn, character_id)
        .await?
        .unwrap_or_default();
    let local_updated = db::list_characters(conn)
        .await?
        .into_iter()
        .find(|row| row.id == character_id)
        .map(|row| row.updated_at)
        .unwrap_or(0);
    let remote = get_character(http, url, secret, character_id).await?;
    Ok(SyncConflict {
        character_id: character_id.to_string(),
        name: name.to_string(),
        local,
        remote: remote.payload,
        local_updated,
        remote_rev: remote.rev,
    })
}

/// Trägt einen Konflikt genau einmal ein (der Ziehen- und der Schieben-Zweig
/// können denselben Charakter melden) und merkt die ID.
#[allow(clippy::too_many_arguments)]
async fn record_conflict(
    conn: &DatabaseConnection,
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    character_id: &str,
    name: &str,
    conflicts: &mut HashSet<String>,
    report: &mut SyncReport,
) -> Result<(), String> {
    if conflicts.insert(character_id.to_string()) {
        report.conflicts.push(
            conflict_entry(conn, http, url, secret, character_id, name).await?,
        );
    }
    Ok(())
}

/// Schreibt den Abgleichstand nach dem Ziehen fort. Konflikte bleiben
/// unangetastet: ihr `rev` bleibt der alte Stand, damit der Schieben-Zweig sie
/// erneut erkennt (kein stilles Überschreiben) und der nächste Abgleich weiter
/// zieht, bis der Nutzer entschieden hat.
fn reconcile_known(
    state: &mut SyncState,
    remote: &[RemoteSummary],
    imported: &HashSet<String>,
    conflicts: &HashSet<String>,
    local_after: &HashMap<String, i64>,
) {
    for entry in remote {
        if conflicts.contains(&entry.id) {
            continue;
        }
        let known = state.characters.entry(entry.id.clone()).or_insert(Known {
            rev: entry.rev,
            local_updated_at: 0,
            picture_rev: 0,
        });
        known.rev = entry.rev;
        if imported.contains(&entry.id) {
            known.local_updated_at =
                local_after.get(&entry.id).copied().unwrap_or(0);
            known.picture_rev = entry.picture_rev.unwrap_or(0);
        }
    }
}

async fn run_sync(conn: &DatabaseConnection) -> Result<SyncReport, String> {
    let (url, secret) = config(conn).await?;
    let http = reqwest::Client::new();
    let remote = list_remote(&http, &url, &secret).await?;
    let mut state = load_state(conn).await?;
    let mut report = SyncReport::default();

    let local_before: HashMap<String, i64> = db::list_characters(conn)
        .await?
        .into_iter()
        .map(|row| (row.id, row.updated_at))
        .collect();

    // --- Ziehen: Serveränderungen übernehmen ---
    let mut imported: HashSet<String> = HashSet::new();
    let mut conflicts: HashSet<String> = HashSet::new();
    for entry in &remote {
        let known = state.characters.get(&entry.id).cloned();
        let remote_changed =
            known.as_ref().map_or(true, |k| k.rev != entry.rev);
        if !remote_changed {
            continue;
        }

        match local_before.get(&entry.id) {
            None => {
                import_remote(conn, &http, &url, &secret, entry).await?;
                imported.insert(entry.id.clone());
                report.pulled += 1;
            }
            Some(&local_updated) => {
                let local_changed = known
                    .as_ref()
                    .map_or(true, |k| k.local_updated_at != local_updated);
                if local_changed {
                    record_conflict(
                        conn,
                        &http,
                        &url,
                        &secret,
                        &entry.id,
                        &entry.name,
                        &mut conflicts,
                        &mut report,
                    )
                    .await?;
                } else {
                    import_remote(conn, &http, &url, &secret, entry).await?;
                    imported.insert(entry.id.clone());
                    report.pulled += 1;
                }
            }
        }
    }

    // Abgleichstand nach dem Ziehen fortschreiben.
    let local_after: HashMap<String, i64> = db::list_characters(conn)
        .await?
        .into_iter()
        .map(|row| (row.id, row.updated_at))
        .collect();
    reconcile_known(&mut state, &remote, &imported, &conflicts, &local_after);

    // --- Schieben: lokale Änderungen hochladen ---
    for local in db::list_characters(conn).await? {
        let known = state.characters.get(&local.id).cloned();
        let local_changed = known
            .as_ref()
            .map_or(true, |k| k.local_updated_at != local.updated_at);
        if !local_changed {
            continue;
        }

        let base = known.as_ref().map(|k| k.rev).unwrap_or(0);
        if let Some(entry) = remote.iter().find(|r| r.id == local.id) {
            if entry.rev != base {
                record_conflict(
                    conn,
                    &http,
                    &url,
                    &secret,
                    &local.id,
                    &local.name,
                    &mut conflicts,
                    &mut report,
                )
                .await?;
                continue;
            }
        }

        let Some(payload) = db::load_character_payload(conn, &local.id).await?
        else {
            continue;
        };

        match put_character(
            &http,
            &url,
            &secret,
            &local.id,
            &local.name,
            base,
            &payload,
        )
        .await?
        {
            Push::Saved(rev) => {
                let known =
                    state.characters.entry(local.id.clone()).or_insert(Known {
                        rev,
                        local_updated_at: local.updated_at,
                        picture_rev: 0,
                    });
                known.rev = rev;
                known.local_updated_at = local.updated_at;
                push_picture(conn, &http, &url, &secret, &local.id, known)
                    .await?;
                report.pushed += 1;
            }
            Push::Conflict => {
                record_conflict(
                    conn,
                    &http,
                    &url,
                    &secret,
                    &local.id,
                    &local.name,
                    &mut conflicts,
                    &mut report,
                )
                .await?;
            }
        }
    }

    save_state(conn, &state).await?;
    Ok(report)
}

/// Lädt einen Serverstand herunter und legt ihn lokal ab.
async fn import_remote(
    conn: &DatabaseConnection,
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    summary: &RemoteSummary,
) -> Result<(), String> {
    if summary.deleted {
        db::delete_character(conn, &summary.id).await?;
        return Ok(());
    }

    let record = get_character(http, url, secret, &summary.id).await?;
    let device_id = db::meta_get_or_create(conn, "device_id").await?;
    db::append_character_payload(
        conn,
        &device_id,
        &summary.id,
        None,
        &record.name,
        &record.payload,
    )
    .await?;

    // Ein lokal geändertes Bild nicht überschreiben; es wird gleich geschoben.
    if summary.picture_rev.is_some()
        && !is_picture_dirty(conn, &summary.id).await?
    {
        if let Some(picture) =
            get_picture(http, url, secret, &summary.id).await?
        {
            db::save_picture(conn, &summary.id, Some(&picture.picture)).await?;
        }
    }
    Ok(())
}

/// Behält den lokalen Stand und überschreibt den Server.
async fn resolve_local(
    conn: &DatabaseConnection,
    character_id: &str,
) -> Result<SyncReport, String> {
    let (url, secret) = config(conn).await?;
    let http = reqwest::Client::new();
    let remote = get_character(&http, &url, &secret, character_id).await?;

    let local_name = db::list_characters(conn)
        .await?
        .into_iter()
        .find(|row| row.id == character_id)
        .map(|row| row.name)
        .unwrap_or_default();
    let Some(payload) = db::load_character_payload(conn, character_id).await?
    else {
        return Err("Charakter existiert lokal nicht.".into());
    };

    let mut state = load_state(conn).await?;
    match put_character(
        &http,
        &url,
        &secret,
        character_id,
        &local_name,
        remote.rev,
        &payload,
    )
    .await?
    {
        Push::Saved(rev) => {
            let local_updated = db::list_characters(conn)
                .await?
                .into_iter()
                .find(|row| row.id == character_id)
                .map(|row| row.updated_at)
                .unwrap_or(0);
            let known = state
                .characters
                .entry(character_id.to_string())
                .or_insert(Known {
                    rev,
                    local_updated_at: local_updated,
                    picture_rev: 0,
                });
            known.rev = rev;
            known.local_updated_at = local_updated;
            push_picture(conn, &http, &url, &secret, character_id, known)
                .await?;
            save_state(conn, &state).await?;
            Ok(SyncReport {
                pulled: 0,
                pushed: 1,
                conflicts: Vec::new(),
            })
        }
        Push::Conflict => Err("Konflikt konnte nicht aufgelöst werden.".into()),
    }
}

/// Übernimmt den Serverstand und verwirft die lokale Version.
async fn resolve_remote(
    conn: &DatabaseConnection,
    character_id: &str,
) -> Result<SyncReport, String> {
    let (url, secret) = config(conn).await?;
    let http = reqwest::Client::new();
    let record = get_character(&http, &url, &secret, character_id).await?;
    let mut state = load_state(conn).await?;

    let picture = if record.deleted {
        db::delete_character(conn, character_id).await?;
        None
    } else {
        let device_id = db::meta_get_or_create(conn, "device_id").await?;
        db::append_character_payload(
            conn,
            &device_id,
            character_id,
            None,
            &record.name,
            &record.payload,
        )
        .await?;
        let picture = get_picture(&http, &url, &secret, character_id).await?;
        if let Some(found) = &picture {
            db::save_picture(conn, character_id, Some(&found.picture)).await?;
        }
        clear_picture_dirty(conn, character_id).await?;
        picture
    };

    let local_updated = db::list_characters(conn)
        .await?
        .into_iter()
        .find(|row| row.id == character_id)
        .map(|row| row.updated_at)
        .unwrap_or(0);
    let known =
        state
            .characters
            .entry(character_id.to_string())
            .or_insert(Known {
                rev: record.rev,
                local_updated_at: local_updated,
                picture_rev: 0,
            });
    known.rev = record.rev;
    known.local_updated_at = local_updated;
    known.picture_rev = picture.map(|p| p.rev).unwrap_or(0);
    save_state(conn, &state).await?;
    Ok(SyncReport {
        pulled: 1,
        pushed: 0,
        conflicts: Vec::new(),
    })
}

// --- Bild ------------------------------------------------------------------

async fn push_picture(
    conn: &DatabaseConnection,
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    character_id: &str,
    known: &mut Known,
) -> Result<(), String> {
    if !is_picture_dirty(conn, character_id).await? {
        return Ok(());
    }

    let Some(data) = db::load_picture(conn, character_id).await? else {
        // Lokal kein Bild: der Server kennt kein Löschen, Merker zurücksetzen.
        clear_picture_dirty(conn, character_id).await?;
        return Ok(());
    };

    match put_picture(http, url, secret, character_id, known.picture_rev, &data)
        .await?
    {
        Push::Saved(rev) => known.picture_rev = rev,
        Push::Conflict => {
            // shortcut: Bilder laufen last-write-wins (das zuletzt schiebende
            // Gerät gewinnt); kein Dialog für ein einzelnes Bild.
            let current = get_picture(http, url, secret, character_id)
                .await?
                .map(|p| p.rev)
                .unwrap_or(0);
            if let Push::Saved(rev) =
                put_picture(http, url, secret, character_id, current, &data)
                    .await?
            {
                known.picture_rev = rev;
            }
        }
    }
    clear_picture_dirty(conn, character_id).await?;
    Ok(())
}

fn dirty_key(character_id: &str) -> String {
    format!("{META_PICTURE_DIRTY}{character_id}")
}

async fn is_picture_dirty(
    conn: &DatabaseConnection,
    character_id: &str,
) -> Result<bool, String> {
    Ok(db::meta_get(conn, &dirty_key(character_id))
        .await?
        .as_deref()
        == Some("1"))
}

async fn clear_picture_dirty(
    conn: &DatabaseConnection,
    character_id: &str,
) -> Result<(), String> {
    db::meta_delete(conn, &dirty_key(character_id)).await
}

// --- HTTP-Helfer -----------------------------------------------------------

async fn config(conn: &DatabaseConnection) -> Result<(String, String), String> {
    let url = db::meta_get(conn, META_URL).await?.unwrap_or_default();
    let secret = db::meta_get(conn, META_SECRET).await?.unwrap_or_default();
    if url.is_empty() || secret.is_empty() {
        return Err("Cloud-Sync ist nicht eingerichtet.".into());
    }
    Ok((url.trim_end_matches('/').to_string(), secret))
}

async fn list_remote(
    http: &reqwest::Client,
    url: &str,
    secret: &str,
) -> Result<Vec<RemoteSummary>, String> {
    let response = http
        .get(format!("{url}/v1/characters"))
        .bearer_auth(secret)
        .send()
        .await
        .map_err(network_error)?;
    if !response.status().is_success() {
        return Err(server_error(response).await);
    }
    response.json().await.map_err(|error| error.to_string())
}

async fn get_character(
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    character_id: &str,
) -> Result<RemoteRecord, String> {
    let response = http
        .get(format!("{url}/v1/characters/{character_id}"))
        .bearer_auth(secret)
        .send()
        .await
        .map_err(network_error)?;
    if !response.status().is_success() {
        return Err(server_error(response).await);
    }
    response.json().await.map_err(|error| error.to_string())
}

/// Wie `get_character`, aber `None`, wenn es den Charakter serverseitig nicht gibt.
async fn get_character_opt(
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    character_id: &str,
) -> Result<Option<RemoteRecord>, String> {
    let response = http
        .get(format!("{url}/v1/characters/{character_id}"))
        .bearer_auth(secret)
        .send()
        .await
        .map_err(network_error)?;
    if response.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    if !response.status().is_success() {
        return Err(server_error(response).await);
    }
    Ok(Some(
        response.json().await.map_err(|error| error.to_string())?,
    ))
}

async fn get_picture(
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    character_id: &str,
) -> Result<Option<RemotePicture>, String> {
    let response = http
        .get(format!("{url}/v1/characters/{character_id}/picture"))
        .bearer_auth(secret)
        .send()
        .await
        .map_err(network_error)?;
    if response.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    if !response.status().is_success() {
        return Err(server_error(response).await);
    }
    Ok(Some(
        response.json().await.map_err(|error| error.to_string())?,
    ))
}

async fn put_character(
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    character_id: &str,
    name: &str,
    base_rev: i64,
    payload: &str,
) -> Result<Push, String> {
    let body = serde_json::json!({
        "name": name,
        "baseRev": base_rev,
        "deleted": false,
        "payload": payload,
    });
    let response = http
        .put(format!("{url}/v1/characters/{character_id}"))
        .bearer_auth(secret)
        .json(&body)
        .send()
        .await
        .map_err(network_error)?;
    push_result(response).await
}

async fn put_picture(
    http: &reqwest::Client,
    url: &str,
    secret: &str,
    character_id: &str,
    base_rev: i64,
    picture: &str,
) -> Result<Push, String> {
    let body = serde_json::json!({ "baseRev": base_rev, "picture": picture });
    let response = http
        .put(format!("{url}/v1/characters/{character_id}/picture"))
        .bearer_auth(secret)
        .json(&body)
        .send()
        .await
        .map_err(network_error)?;
    push_result(response).await
}

async fn push_result(response: reqwest::Response) -> Result<Push, String> {
    let status = response.status();
    if status.is_success() {
        let rev: RevResponse =
            response.json().await.map_err(|error| error.to_string())?;
        Ok(Push::Saved(rev.rev))
    } else if status == reqwest::StatusCode::CONFLICT {
        Ok(Push::Conflict)
    } else {
        Err(server_error(response).await)
    }
}

fn network_error(error: reqwest::Error) -> String {
    format!("Server nicht erreichbar: {error}")
}

async fn server_error(response: reqwest::Response) -> String {
    let status = response.status();
    let text = response.text().await.unwrap_or_default();
    format!("Server antwortete mit {status}: {text}")
}

// --- Abgleichstand ---------------------------------------------------------

async fn load_state(conn: &DatabaseConnection) -> Result<SyncState, String> {
    match db::load_setting(conn, SETTING_STATE).await? {
        Some(json) => {
            serde_json::from_str(&json).map_err(|error| error.to_string())
        }
        None => Ok(SyncState::default()),
    }
}

async fn save_state(
    conn: &DatabaseConnection,
    state: &SyncState,
) -> Result<(), String> {
    let json =
        serde_json::to_string(state).map_err(|error| error.to_string())?;
    db::save_setting(conn, SETTING_STATE, &json).await
}

#[cfg(test)]
mod tests {
    use super::*;

    fn summary(id: &str, rev: i64) -> RemoteSummary {
        RemoteSummary {
            id: id.to_string(),
            name: "Anna".into(),
            rev,
            deleted: false,
            picture_rev: None,
        }
    }

    fn known(rev: i64, local_updated_at: i64) -> Known {
        Known {
            rev,
            local_updated_at,
            picture_rev: 0,
        }
    }

    #[test]
    fn konflikt_behaelt_den_alten_stand() {
        let mut state = SyncState::default();
        state.characters.insert("c".into(), known(3, 100));
        let conflicts: HashSet<String> = ["c".to_string()].into();

        reconcile_known(
            &mut state,
            &[summary("c", 5)],
            &HashSet::new(),
            &conflicts,
            &HashMap::new(),
        );

        // Der Serverstand (5) darf den Konflikt nicht verschwinden lassen.
        assert_eq!(state.characters["c"].rev, 3);
        assert_eq!(state.characters["c"].local_updated_at, 100);
    }

    #[test]
    fn importierter_stand_wird_fortgeschrieben() {
        let mut state = SyncState::default();
        let imported: HashSet<String> = ["c".to_string()].into();
        let mut local_after = HashMap::new();
        local_after.insert("c".to_string(), 777);

        reconcile_known(
            &mut state,
            &[summary("c", 5)],
            &imported,
            &HashSet::new(),
            &local_after,
        );

        assert_eq!(state.characters["c"].rev, 5);
        assert_eq!(state.characters["c"].local_updated_at, 777);
    }

    #[test]
    fn unbekannter_stand_wird_angelegt() {
        let mut state = SyncState::default();
        reconcile_known(
            &mut state,
            &[summary("neu", 2)],
            &HashSet::new(),
            &HashSet::new(),
            &HashMap::new(),
        );

        assert_eq!(state.characters["neu"].rev, 2);
        assert_eq!(state.characters["neu"].local_updated_at, 0);
    }
}
