import { invoke } from "@tauri-apps/api/core";
import type { CharacterRepository, CharacterState } from "@/model/character";
import type { PictureRepository } from "@/model/character";
import type { RulesetRepository, RulesetRevision } from "@/model/ruleset";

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
    })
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
