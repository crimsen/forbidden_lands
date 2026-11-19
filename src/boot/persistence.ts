import { defineBoot } from "#q-app";
import { seedRuleset } from "@/model/ruleset";
import { useCatalogStore } from "@/stores/catalog";
import { useCharacterStore } from "@/stores/character";
import {
  createTauriCharacterRepository,
  createTauriRulesetRepository,
  initialize
} from "@/infrastructure/tauri";
import { hydrateCharacter } from "@/infrastructure/persistence";

export default defineBoot(async () => {
  const session = await initialize();

  // Stammdaten: aus der Datenbank laden oder einmalig aus dem TS-Seed anlegen.
  const rulesets = createTauriRulesetRepository();
  const stored = await rulesets.load();
  const ruleset = stored?.ruleset ?? seedRuleset();
  const rulesetRevisionId = stored?.id ?? (await rulesets.append(ruleset));
  useCatalogStore().hydrate(ruleset);

  // Charakter erst danach: die Startwerte kommen aus dem geladenen Regelwerk.
  const characters = createTauriCharacterRepository(rulesetRevisionId);
  await hydrateCharacter(useCharacterStore(), characters, session.characterId);
});
