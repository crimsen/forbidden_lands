//! Brücke zur Owlbear-Rodeo-Extension: ein WebSocket auf Loopback, über den die
//! Extension Würfelaufträge bekommt und Ergebnisse zurückschickt.
//!
//! Protokoll (JSON, beide Richtungen):
//!   ext → app  {"v":1,"type":"hello","token":"…"}
//!   app → ext  {"v":1,"type":"ready","appVersion":"…"}
//!   app → ext  {"v":1,"type":"roll","id":"…","notation":"3d6","label":"…","target":"everyone"}
//!   ext → app  {"v":1,"type":"roll-result","id":"…", …}
//!   ext → app  {"v":1,"type":"roll-error","id":"…","message":"…"}
//!   app → ext  {"v":1,"type":"ruleset","ruleset":{…}}
//!   app → ext  {"v":1,"type":"character","view":{…}}
//!   app → ext  {"v":1,"type":"character-clear"}
//!   ext → app  {"v":1,"type":"character-action","action":"…","args":{…}}
//!   app → ext  {"v":1,"type":"characters","items":[{"id":"…","name":"…"}],"currentId":"…"}
//!   ext → app  {"v":1,"type":"open-character","characterId":"…"}
//!   ext → app  {"v":1,"type":"roll-request","requestId":"…","kind":"…","params":{…}}
//!   ext → app  {"v":1,"type":"roll-push","requestId":"…"}
//!   ext → app  {"v":1,"type":"roll-apply","requestId":"…","apply":"…","payload":{…}}
//!   app → ext  {"v":1,"type":"roll-evaluation","requestId":"…","evaluation":{…}}
//!
//! Der Client ist nicht vertrauenswürdig: eingehend wird nur diese Allowlist
//! durchgereicht, und die Frontend-Seite mappt sie auf feste Store-Aktionen.

use std::{sync::Mutex, time::Duration};

use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager, State};
use tokio::{
    net::{TcpListener, TcpStream},
    sync::mpsc,
    time::timeout,
};
use tokio_tungstenite::{accept_async, connect_async, tungstenite::Message};

pub const BRIDGE_PORT: u16 = 47_823;

/// Standard-Relay, wenn in den Einstellungen keiner gesetzt ist. Muss zu
/// `DEFAULT_RELAY_URL` im Frontend (`src/stores/bridge.ts`) passen.
const DEFAULT_RELAY_URL: &str = "wss://owlbear.flaschengeist.dev/bridge/relay";

/// Obergrenze einer eingehenden Nachricht (DoS-Schutz).
const MAX_MESSAGE_BYTES: usize = 256 * 1024;

/// Nachrichtentypen, die der Client senden darf. Alles andere wird verworfen.
const ALLOWED_INBOUND: &[&str] = &[
    "roll-result",
    "roll-error",
    "roll-request",
    "roll-push",
    "roll-apply",
    "character-action",
    "open-character",
];

/// Ein Client gleichzeitig; eine zweite Verbindung übernimmt.
pub struct Bridge {
    sender: Mutex<Option<(u64, mpsc::UnboundedSender<String>)>>,
    /// Kopplungscode; wird beim ersten Start erzeugt (siehe `lib.rs`).
    token: Mutex<String>,
}

impl Bridge {
    pub fn new(token: String) -> Self {
        Self {
            sender: Mutex::new(None),
            token: Mutex::new(token),
        }
    }

    fn token(&self) -> String {
        self.token.lock().expect("Bridge-Mutex").clone()
    }

    fn set_token(&self, token: String) {
        *self.token.lock().expect("Bridge-Mutex") = token;
    }

    /// Trennt den aktuellen Client (der Sender-Kanal schließt den Socket).
    fn disconnect(&self) {
        *self.sender.lock().expect("Bridge-Mutex") = None;
    }

    fn set(&self, entry: Option<(u64, mpsc::UnboundedSender<String>)>) {
        *self.sender.lock().expect("Bridge-Mutex") = entry;
    }

    fn is_connected(&self) -> bool {
        self.sender.lock().expect("Bridge-Mutex").is_some()
    }

    fn clear(&self, generation: u64) {
        let mut sender = self.sender.lock().expect("Bridge-Mutex");
        if sender.as_ref().is_some_and(|(id, _)| *id == generation) {
            *sender = None;
        }
    }

    fn send(&self, text: String) -> Result<(), String> {
        let sender = self.sender.lock().expect("Bridge-Mutex");
        let (_, channel) =
            sender.as_ref().ok_or("Keine Extension verbunden.")?;
        channel
            .send(text)
            .map_err(|_| "Verbindung verloren.".into())
    }
}

/// Startet den Listener im Hintergrund; ein belegter Port ist kein Absturz.
pub fn spawn(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        if let Err(error) = listen(app).await {
            log::warn!("Bridge nicht gestartet: {error}");
        }
    });
}

/// Verbindet die App **ausgehend** mit dem WSS-Relay (Einstellung
/// `bridge_relay_url`, sonst `DEFAULT_RELAY_URL`) und betreibt darüber dieselbe
/// Bridge. So erreicht die Extension die App auch im Chrome, der
/// `ws://localhost` blockiert. Die lokale Loopback-Bridge läuft weiter.
pub fn spawn_relay(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        loop {
            let db = app.state::<crate::db::Db>().db.clone();
            let stored = crate::db::load_setting(&db, "bridge_relay_url")
                .await
                .ok()
                .flatten()
                .unwrap_or_default();
            let stored = stored.trim();
            let url = if stored.is_empty() {
                DEFAULT_RELAY_URL.to_string()
            } else {
                stored.to_string()
            };
            let token = app.state::<Bridge>().token();
            log::info!("Relay: verbinde mit {url}");
            if let Err(error) = connect_relay(&app, &url, &token).await {
                log::warn!("Bridge-Relay beendet: {error}");
            }
            let _ = app.emit("bridge:status", json!({ "connected": false }));
            tokio::time::sleep(Duration::from_secs(5)).await;
        }
    });
}

async fn connect_relay(
    app: &AppHandle,
    url: &str,
    token: &str,
) -> Result<(), Box<dyn std::error::Error>> {
    let request = format!("{url}?role=host&token={token}");
    let (socket, _) = connect_async(request.as_str()).await?;
    log::info!("Bridge: mit Relay verbunden ({url})");

    let (mut sink, mut source) = socket.split();
    let generation = next_generation();
    let (sender, mut outgoing) = mpsc::unbounded_channel::<String>();
    app.state::<Bridge>().set(Some((generation, sender)));

    loop {
        tokio::select! {
            message = outgoing.recv() => {
                let Some(text) = message else { break };
                sink.send(Message::text(text)).await?;
            }
            message = source.next() => {
                let Some(message) = message else { break };
                let message = message?;
                if !message.is_text() {
                    continue;
                }
                let text = message.into_text()?.to_string();
                if text.len() > MAX_MESSAGE_BYTES {
                    log::warn!("Bridge: Nachricht zu groß ({} Bytes)", text.len());
                    continue;
                }
                let Ok(value) = serde_json::from_str::<Value>(&text) else {
                    log::warn!("Bridge: ungültiges JSON: {text}");
                    continue;
                };
                let kind = value.get("type").and_then(Value::as_str).unwrap_or("");
                if kind == "peer" {
                    // Das Relay meldet, ob die Extension da/weg ist: bei Ankunft
                    // „ready“ senden und den Verbindungsstatus setzen.
                    let connected = value
                        .get("connected")
                        .and_then(Value::as_bool)
                        .unwrap_or(false);
                    if connected {
                        let _ = app.state::<Bridge>().send(
                            json!({"v": 1, "type": "ready", "appVersion": env!("CARGO_PKG_VERSION")})
                                .to_string(),
                        );
                    }
                    app.emit("bridge:status", json!({ "connected": connected }))?;
                    continue;
                }
                if kind == "hello" {
                    // Über das Relay ist der Kopplungscode bereits geprüft;
                    // „ready“ geht über den Senderkanal (kein zweiter Borrow).
                    let _ = app.state::<Bridge>().send(
                        json!({"v": 1, "type": "ready", "appVersion": env!("CARGO_PKG_VERSION")})
                            .to_string(),
                    );
                    app.emit("bridge:status", json!({ "connected": true }))?;
                    continue;
                }
                if !ALLOWED_INBOUND.contains(&kind) {
                    log::warn!("Bridge: Nachrichtentyp abgelehnt: {kind}");
                    continue;
                }
                log::info!("Bridge: Nachricht von der Extension: {text}");
                app.emit("bridge:message", value)?;
            }
        }
    }

    app.state::<Bridge>().clear(generation);
    let connected = app.state::<Bridge>().is_connected();
    app.emit("bridge:status", json!({ "connected": connected }))?;
    Ok(())
}

fn next_generation() -> u64 {
    let mut counter = NEXT_GENERATION.lock().expect("Bridge-Zähler");
    *counter += 1;
    *counter
}

async fn listen(app: AppHandle) -> std::io::Result<()> {
    let v4 = TcpListener::bind(("127.0.0.1", BRIDGE_PORT)).await?;
    log::info!("Bridge lauscht auf localhost:{BRIDGE_PORT}");

    // `localhost` löst je nach System auf IPv4 oder IPv6 auf — beide anbieten.
    match TcpListener::bind(("::1", BRIDGE_PORT)).await {
        Ok(listener) => {
            let app = app.clone();
            tauri::async_runtime::spawn(async move {
                if let Err(error) = accept_loop(app, listener).await {
                    log::warn!("Bridge (IPv6) beendet: {error}");
                }
            });
        }
        Err(error) => log::warn!("Bridge: kein IPv6-Listener ({error})"),
    }

    accept_loop(app, v4).await
}

async fn accept_loop(
    app: AppHandle,
    listener: TcpListener,
) -> std::io::Result<()> {
    loop {
        let (stream, peer) = listener.accept().await?;
        if !peer.ip().is_loopback() {
            log::warn!(
                "Bridge: Nicht-Loopback-Verbindung von {peer} abgelehnt"
            );
            continue;
        }
        let app = app.clone();
        tauri::async_runtime::spawn(async move {
            if let Err(error) = handle(app.clone(), stream).await {
                log::warn!("Bridge-Verbindung beendet: {error}");
            }
        });
    }
}

async fn handle<R: tauri::Runtime>(
    app: AppHandle<R>,
    stream: TcpStream,
) -> Result<(), Box<dyn std::error::Error>> {
    let mut socket = accept_async(stream).await?;

    let hello = timeout(Duration::from_secs(10), socket.next())
        .await
        .map_err(|_| "Handshake-Timeout")?
        .ok_or("Verbindung ohne Handshake geschlossen")??;
    let expected = app.state::<Bridge>().token();
    if hello_token(&hello.to_string()).as_deref() != Some(expected.as_str()) {
        socket.close(None).await?;
        return Err("Handshake ohne gültigen Kopplungscode".into());
    }

    socket
        .send(Message::text(
            json!({"v": 1, "type": "ready", "appVersion": env!("CARGO_PKG_VERSION")})
                .to_string(),
        ))
        .await?;

    let generation = next_generation();
    let (sender, mut outgoing) = mpsc::unbounded_channel::<String>();
    app.state::<Bridge>().set(Some((generation, sender)));
    app.emit("bridge:status", json!({ "connected": true }))?;

    let (mut sink, mut source) = socket.split();
    loop {
        tokio::select! {
            message = outgoing.recv() => {
                let Some(text) = message else { break };
                sink.send(Message::text(text)).await?;
            }
            message = source.next() => {
                let Some(message) = message else { break };
                let message = message?;
                if !message.is_text() {
                    continue;
                }
                let text = message.into_text()?.to_string();
                if text.len() > MAX_MESSAGE_BYTES {
                    log::warn!("Bridge: Nachricht zu groß ({} Bytes)", text.len());
                    continue;
                }
                match serde_json::from_str::<Value>(&text) {
                    Ok(value) => {
                        let kind =
                            value.get("type").and_then(Value::as_str).unwrap_or("");
                        if !ALLOWED_INBOUND.contains(&kind) {
                            log::warn!("Bridge: Nachrichtentyp abgelehnt: {kind}");
                            continue;
                        }
                        log::info!("Bridge: Nachricht von der Extension: {text}");
                        app.emit("bridge:message", value)?;
                    }
                    Err(error) => log::warn!("Bridge: ungültiges JSON ({error}): {text}"),
                }
            }
        }
    }

    app.state::<Bridge>().clear(generation);
    // Eine zweite Verbindung kann den Sender schon übernommen haben.
    let connected = app.state::<Bridge>().is_connected();
    app.emit("bridge:status", json!({ "connected": connected }))?;
    Ok(())
}

/// Token aus einer hello-Nachricht; `None` für alles andere.
fn hello_token(text: &str) -> Option<String> {
    let value: Value = serde_json::from_str(text).ok()?;
    if value.get("type")?.as_str()? != "hello" {
        return None;
    }
    Some(value.get("token")?.as_str()?.to_string())
}

static NEXT_GENERATION: Mutex<u64> = Mutex::new(0);

#[tauri::command]
pub fn bridge_status(state: State<'_, Bridge>) -> bool {
    state.is_connected()
}

/// Kopplungscode für die Extension (Anzeige in den Einstellungen).
#[tauri::command]
pub fn bridge_token(state: State<'_, Bridge>) -> String {
    state.token()
}

/// Erzeugt einen neuen Kopplungscode und trennt die aktuelle Verbindung.
#[tauri::command]
pub async fn bridge_regenerate_token(
    db: State<'_, crate::db::Db>,
    state: State<'_, Bridge>,
) -> Result<String, String> {
    let token = uuid::Uuid::new_v4().to_string();
    crate::db::meta_set(&db.db, "bridge_token", &token).await?;
    state.set_token(token.clone());
    state.disconnect();
    log::info!("Bridge: neuer Kopplungscode erzeugt");
    Ok(token)
}

/// Schickt eine beliebige Nachricht an die Extension (Frontend ist vertrauenswürdig).
#[tauri::command]
pub fn bridge_send(state: State<'_, Bridge>, message: Value) -> Result<(), String> {
    let mut envelope = message;
    if let Value::Object(map) = &mut envelope {
        map.insert("v".into(), json!(1));
    }
    state.send(envelope.to_string())
}

#[tauri::command]
pub fn bridge_roll(
    state: State<'_, Bridge>,
    notation: String,
    label: String,
    target: String,
) -> Result<String, String> {
    let id = uuid::Uuid::new_v4().to_string();
    log::info!("Bridge: Wurf {id} gesendet ({label}, {target}): {notation}");
    let message = json!({
        "v": 1,
        "type": "roll",
        "id": id,
        "notation": notation,
        "label": label,
        "target": target
    });
    state.send(message.to_string())?;
    Ok(id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tauri::{
        test::{mock_builder, mock_context, noop_assets},
        Listener,
    };
    use tokio_tungstenite::connect_async;

    const TEST_TOKEN: &str = "test-kopplungscode";

    #[test]
    fn nimmt_nur_hello_mit_token() {
        assert_eq!(
            hello_token(r#"{"type":"hello","token":"test-kopplungscode"}"#),
            Some("test-kopplungscode".into())
        );
        assert_eq!(hello_token(r#"{"type":"roll","token":"x"}"#), None);
        assert_eq!(hello_token(r#"{"type":"hello"}"#), None);
        assert_eq!(hello_token("kein json"), None);
    }

    #[tokio::test]
    async fn handshake_meldet_und_reicht_nachrichten_durch() {
        let app = mock_builder()
            .manage(Bridge::new(TEST_TOKEN.into()))
            .build(mock_context(noop_assets()))
            .expect("Mock-App");
        let (tx, mut emitted) = mpsc::unbounded_channel::<String>();
        app.listen_any("bridge:message", move |event: tauri::Event| {
            let _ = tx.send(event.payload().to_string());
        });

        let listener = TcpListener::bind(("127.0.0.1", 0)).await.expect("Port");
        let addr = listener.local_addr().expect("Adresse");
        let bridge_handle = app.handle().clone();
        tokio::spawn(async move {
            let (stream, _) = listener.accept().await.expect("accept");
            let _ = handle(bridge_handle, stream).await;
        });

        let (mut client, _) = connect_async(format!("ws://{addr}"))
            .await
            .expect("verbinden");
        client
            .send(Message::text(format!(
                r#"{{"type":"hello","token":"{TEST_TOKEN}"}}"#
            )))
            .await
            .expect("hello");

        let ready = client.next().await.expect("Antwort").expect("Frame");
        assert!(ready.to_string().contains("\"ready\""));

        client
            .send(Message::text(
                r#"{"type":"roll-result","id":"1","result":5}"#,
            ))
            .await
            .expect("Ergebnis");
        let received = timeout(Duration::from_secs(1), emitted.recv())
            .await
            .expect("Event-Timeout")
            .expect("Event");
        assert!(received.contains("\"roll-result\""));

        client.close(None).await.expect("schließen");
    }

    #[test]
    fn erlaubt_den_charakterwechsel() {
        assert!(ALLOWED_INBOUND.contains(&"open-character"));
    }

    #[tokio::test]
    async fn lehnt_unerlaubte_nachrichtentypen_ab() {
        let app = mock_builder()
            .manage(Bridge::new(TEST_TOKEN.into()))
            .build(mock_context(noop_assets()))
            .expect("Mock-App");
        let (tx, mut emitted) = mpsc::unbounded_channel::<String>();
        app.listen_any("bridge:message", move |event: tauri::Event| {
            let _ = tx.send(event.payload().to_string());
        });

        let listener = TcpListener::bind(("127.0.0.1", 0)).await.expect("Port");
        let addr = listener.local_addr().expect("Adresse");
        let bridge_handle = app.handle().clone();
        tokio::spawn(async move {
            let (stream, _) = listener.accept().await.expect("accept");
            let _ = handle(bridge_handle, stream).await;
        });

        let (mut client, _) = connect_async(format!("ws://{addr}"))
            .await
            .expect("verbinden");
        client
            .send(Message::text(format!(
                r#"{{"type":"hello","token":"{TEST_TOKEN}"}}"#
            )))
            .await
            .expect("hello");
        let _ = client.next().await.expect("Antwort").expect("Frame");

        // `evil` steht nicht auf der Allowlist und darf kein Event auslösen.
        client
            .send(Message::text(r#"{"type":"evil","command":"rm -rf"}"#))
            .await
            .expect("evil");
        assert!(
            timeout(Duration::from_millis(300), emitted.recv())
                .await
                .is_err(),
            "unerlaubter Typ wurde durchgereicht"
        );

        client.close(None).await.expect("schließen");
    }

    /// Braucht Netzwerk: prüft, ob der App-Client (rustls/webpki-roots) das
    /// Relay-Zertifikat akzeptiert. Lauf: `cargo test relay_tls -- --ignored`.
    #[tokio::test]
    #[ignore = "braucht Netzwerk/Relay"]
    async fn relay_tls_verbindung_klappt() {
        let url =
            "wss://owlbear.flaschengeist.dev/bridge/relay?role=host&token=tls-diag";
        let (socket, response) = connect_async(url).await.expect("Relay TLS");
        assert_eq!(response.status(), 101);
        drop(socket);
    }
}
