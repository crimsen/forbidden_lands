import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { BridgeMessage, BridgeRepository } from "@/model/bridge";
import type {
  CharacterRepository,
  CharacterState,
  CharacterSummary
} from "@/model/character";
import type { PictureRepository } from "@/model/character";
import type { RulesetRepository, RulesetRevision } from "@/model/ruleset";
import type { SettingsRepository } from "@/model/settings";
import {
  DEFAULT_AUTO_SYNC_MINUTES,
  type SyncConflict,
  type SyncDecision,
  type SyncReport,
  type SyncRepository,
  type SyncStatus
} from "@/model/sync";

export interface Session {
  deviceId: string;
  characterId: string;
}

/** Liefert (und erzeugt bei Bedarf) die stabilen IDs aus Rust. */
export const initialize = () => invoke<Session>("initialize");

export const createTauriCharacterRepository = (
  rulesetRevisionId: string | null
): CharacterRepository => ({
  load: characterId =>
    invoke<CharacterState | null>("load_character", { characterId }),
  append: (characterId, state) =>
    invoke<void>("append_character_revision", {
      characterId,
      state,
      rulesetRevisionId
    }),
  list: () => invoke<CharacterSummary[]>("list_characters"),
  create: name => invoke<string>("create_character", { name }),
  remove: characterId => invoke<void>("delete_character", { characterId }),
  ensure: (characterId, name) =>
    invoke<void>("ensure_character", { characterId, name }),
  remember: characterId => invoke<void>("remember_character", { characterId })
});

export const createTauriRulesetRepository = (): RulesetRepository => ({
  load: () => invoke<RulesetRevision | null>("load_ruleset"),
  append: ruleset => invoke<string>("append_ruleset_revision", { ruleset })
});

export const createTauriPictureRepository = (): PictureRepository => ({
  load: characterId => invoke<string | null>("load_picture", { characterId }),
  save: (characterId, data) =>
    invoke<void>("save_picture", { characterId, data })
});

export const createTauriSettingsRepository = (): SettingsRepository => ({
  load: key => invoke<string | null>("load_setting", { key }),
  save: (key, value) => invoke<void>("save_setting", { key, value })
});

/** Schlüssel des Auto-Sync-Intervalls in der Einstellungs-Tabelle. */
const AUTO_SYNC_KEY = "sync_auto_sync_minutes";

export const createTauriSyncRepository = (): SyncRepository => ({
  configure: (url, secret) => invoke<void>("sync_configure", { url, secret }),
  status: () => invoke<SyncStatus>("sync_status"),
  now: () => invoke<SyncReport>("sync_now"),
  resolve: (characterId, decision: SyncDecision) =>
    invoke<SyncReport>("sync_resolve", { characterId, decision }),
  compare: characterId => invoke<SyncConflict>("sync_compare", { characterId }),
  autoSyncMinutes: async () => {
    const raw = await invoke<string | null>("load_setting", {
      key: AUTO_SYNC_KEY
    });
    const minutes = Number(raw);
    return raw !== null &&
      raw !== "" &&
      Number.isFinite(minutes) &&
      minutes >= 0
      ? minutes
      : DEFAULT_AUTO_SYNC_MINUTES;
  },
  setAutoSyncMinutes: minutes =>
    invoke<void>("save_setting", {
      key: AUTO_SYNC_KEY,
      value: String(minutes)
    })
});

export const createTauriBridgeRepository = (): BridgeRepository => ({
  status: () => invoke<boolean>("bridge_status"),
  token: () => invoke<string>("bridge_token"),
  regenerateToken: () => invoke<string>("bridge_regenerate_token"),
  roll: (notation, label, target) =>
    invoke<string>("bridge_roll", { notation, label, target }),
  send: message => invoke<void>("bridge_send", { message }),
  relayUrl: () =>
    invoke<string | null>("load_setting", { key: "bridge_relay_url" }),
  setRelayUrl: url =>
    invoke<void>("save_setting", { key: "bridge_relay_url", value: url }),
  listen: async (onMessage, onStatus) => {
    await listen<BridgeMessage>("bridge:message", event =>
      onMessage(event.payload)
    );
    await listen<{ connected: boolean }>("bridge:status", event =>
      onStatus(event.payload.connected)
    );
  }
});
