import { defineBoot } from "#q-app";
import { seedRuleset } from "@/model/ruleset";
import { useCatalogStore } from "@/stores/catalog";
import { useCharacterStore } from "@/stores/character";
import {
  createSqliteCharacterRepository,
  createSqliteRulesetRepository,
  openDatabase,
  stableId
} from "@/infrastructure/sqlite";
import { hydrateCharacter } from "@/infrastructure/persistence";

export default defineBoot(async () => {
  const db = await openDatabase();
  const deviceId = await stableId(db, "device_id");
  const characterId = await stableId(db, "current_character_id");

  // Stammdaten: aus der Datenbank laden oder einmalig aus dem TS-Seed anlegen.
  const rulesets = createSqliteRulesetRepository(db, deviceId);
  const storedRuleset = await rulesets.load();
  const ruleset = storedRuleset ?? seedRuleset();
  if (!storedRuleset) await rulesets.append(ruleset);
  useCatalogStore().hydrate(ruleset);

  // Charakter erst danach: die Startwerte kommen aus dem geladenen Regelwerk.
  const characters = createSqliteCharacterRepository(db, deviceId, null);
  await hydrateCharacter(useCharacterStore(), characters, characterId);
});
