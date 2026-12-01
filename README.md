# Verbotene Lande

Digitaler Charakterbogen für das TTRPG **Verbotene Lande**.
Quasar 2 + Vue 3 + TypeScript, verpackt als Tauri-2-Desktop-App mit
SQLite-Speicher.

## Voraussetzungen

- Node.js `>= 26 || ^24 || ^22.12`
- yarn 1.22
- Rust `>= 1.94`
- Tauri CLI:

```bash
cargo install tauri-cli --version "^2" --locked
```

### Linux

Fedora:

```bash
sudo dnf install webkit2gtk4.1-devel openssl-devel \
  libappindicator-gtk3-devel librsvg2-devel
sudo dnf group install "C Development Tools and Libraries"
```

Debian/Ubuntu:

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

Für Windows-Cross-Builds zusätzlich:

```bash
# Fedora
sudo dnf install mingw64-nsis lld llvm clang

# Debian/Ubuntu
sudo apt install nsis lld llvm clang
```

Falls NSIS-Stubs oder -Plugins fehlen, laut Tauri-Doku nachinstallieren:

```bash
wget https://github.com/tauri-apps/binary-releases/releases/download/nsis-3/nsis-3.zip
unzip nsis-3.zip
sudo cp nsis-3.08/Stubs/* /usr/share/nsis/Stubs/
sudo cp -r nsis-3.08/Plugins/** /usr/share/nsis/Plugins/
```

### Windows

- Visual Studio 2022 Build Tools mit „Desktop development with C++“
- WebView2-Runtime (auf Windows 10/11 vorinstalliert)
- Rust-Toolchain für MSVC
- Tauri CLI wie oben

## Installation

```bash
yarn install
```

## Entwicklung

```bash
cargo tauri dev
```

Das startet den Quasar-Dev-Server auf Port **9000** und öffnet das
Tauri-Fenster. `yarn dev` startet nur das Frontend und scheitert ohne
Tauri-Backend.

## Prüfen

```bash
yarn lint:check
yarn typecheck
yarn test
cd src-tauri && cargo test
```

Einen einzelnen Vitest-Lauf eingrenzen:

```bash
yarn test src/model/load
```

## Builds

### Linux nativ

```bash
cargo tauri build
```

Ergebnis:

```text
src-tauri/target/release/bundle/deb/
src-tauri/target/release/bundle/rpm/
src-tauri/target/release/bundle/appimage/
```

Auf sehr neuen Distributionen (z. B. Fedora 44) kann das von Tauri
mitgelieferte `strip` an `.relr.dyn`-Sektionen scheitern. Workaround:

```bash
NO_STRIP=1 cargo tauri build
```

### Windows nativ

```bash
cargo tauri build
```

Ergebnis:

```text
src-tauri/target/release/bundle/msi/
src-tauri/target/release/bundle/nsis/
```

MSI benötigt WiX und das optionale Windows-Feature VBSCRIPT. NSIS hat diese
Abhängigkeit nicht.

### Windows von Linux bauen

Tauri kann Windows-NSIS-Installer (`-setup.exe`) von Linux aus cross-kompilieren.
MSI ist nur auf Windows möglich.

```bash
rustup target add x86_64-pc-windows-msvc
cargo install --locked cargo-xwin

cargo tauri build \
  --runner cargo-xwin \
  --target x86_64-pc-windows-msvc
```

Ergebnis:

```text
src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/
```

`cargo-xwin` lädt beim ersten Lauf Windows-SDK und CRT herunter. Mit
`XWIN_CACHE_DIR` lässt sich der Cache zwischen Projekten teilen. Der
Cross-Build ist laut Tauri weniger getestet als ein nativer Windows-Build.

### Nur Frontend

```bash
yarn build
```

Das erzeugt `dist/spa`, ist aber **keine lauffähige Web-App**: Ohne
Tauri-Backend fehlen Datenbank und Persistenz.

## Portable Builds

### Linux: AppImage

Das AppImage aus `bundle/appimage/` ist eine einzelne portable Datei:

```bash
chmod +x Verbotene\ Lande_*.AppImage
./Verbotene\ Lande_*.AppImage
```

Falls FUSE fehlt:

```bash
./Verbotene\ Lande_*.AppImage --appimage-extract-and-run
```

### Windows: einzelne Exe

```bash
# nativ
cargo tauri build --no-bundle

# von Linux cross
cargo tauri build --no-bundle \
  --runner cargo-xwin --target x86_64-pc-windows-msvc
```

Ergebnis: `verbotene-lande.exe` unter `src-tauri/target/release/` bzw.
`src-tauri/target/x86_64-pc-windows-msvc/release/`. Die Exe kann ohne
Installer weitergegeben werden; WebView2 muss auf dem Zielsystem vorhanden
sein. Es gibt keinen Uninstaller, keine Shortcuts und kein Auto-Update.

### Daten mitnehmen

Standardmäßig liegt die SQLite-Datei im App-Datenverzeichnis:

- Linux: `~/.local/share/dev.flaschengeist.forbiddenlands/forbidden-lands.db`
- Windows: `%APPDATA%\dev.flaschengeist.forbiddenlands\forbidden-lands.db`

Für eine portable Installation eine leere Datei `portable` neben die Exe bzw.
das AppImage legen. Die Datenbank landet dann im Ordner `data/` daneben.
Alternativ ein Zielverzeichnis erzwingen:

```bash
FORBIDDEN_LANDS_DATA_DIR=/pfad/zu/daten ./verbotene-lande
```

Der Ordner muss schreibbar sein (nicht `Program Files` oder ein schreibgeschützter
AppImage-Mount).

## Release

Ein Tag `v*` löst die GitHub-Actions-Pipeline aus. Sie baut auf Linux:

- Linux: `.deb`, `.rpm`, `.AppImage`
- Windows: NSIS `-setup.exe` per `cargo-xwin`

und legt einen Draft-Release an. MSI wird dort nicht gebaut, weil WiX Windows
voraussetzt.

## Owlbear-Bridge und WSS-Relay

Die App stellt der Owlbear-Rodeo-Extension eine Bridge bereit: lokal auf dem
Loopback-Port **47823** und zusätzlich **ausgehend** über einen **WSS-Relay**,
damit die Extension die App auch im Chrome erreicht, der `ws://localhost`
blockiert. Standard ist
`wss://owlbear.flaschengeist.dev/bridge/relay` (änderbar unter Einstellungen →
„WSS-Relay-Adresse“). Der **Kopplungscode** steht ebenfalls in den Einstellungen
und wird in der Extension eingetragen. Verbindungs-/Relay-Logs landen auf stderr
und in `bridge.log` im App-Datenverzeichnis.

## Projektstruktur

- `src/model/` — Regelwerk, Kataloge und Berechnungen (reines TypeScript)
- `src/stores/` — Pinia-Stores für Charakter, Katalog und Einstellungen
- `src/infrastructure/` — Persistenz-Adapter (Tauri und Test-Memory)
- `src-tauri/` — Rust-Backend, SQLite, Migrationen und Desktop-Konfiguration

## Lizenz

MIT — siehe [LICENSE](LICENSE). © 2026 crimsen.
