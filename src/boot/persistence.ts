import { defineBoot } from "#q-app";
import { seedRuleset, type Ruleset } from "@/model/ruleset";
import { useCatalogStore } from "@/stores/catalog";
import { useCharactersStore } from "@/stores/characters";
import {
  createTauriCharacterRepository,
  createTauriPictureRepository,
  createTauriRulesetRepository,
  initialize
} from "@/infrastructure/tauri";

export default defineBoot(async () => {
  const session = await initialize();

  // Stammdaten: neuesten Katalog laden, bei neuer Seed-Version eine Revision
  // anhängen (so erreichen Katalogänderungen auch bestehende Installationen).
  const rulesets = createTauriRulesetRepository();
  const stored = await rulesets.load();
  const seed = seedRuleset();

  let ruleset: Ruleset;
  let rulesetRevisionId: string;
  if (stored && stored.ruleset.seedVersion >= seed.seedVersion) {
    ruleset = stored.ruleset;
    rulesetRevisionId = stored.id;
  } else {
    ruleset = seed;
    rulesetRevisionId = await rulesets.append(seed);
  }
  useCatalogStore().hydrate(ruleset);

  // Charakter erst danach: die Startwerte kommen aus dem geladenen Regelwerk.
  const characters = useCharactersStore();
  characters.init({
    characters: createTauriCharacterRepository(rulesetRevisionId),
    pictures: createTauriPictureRepository()
  });
  await characters.open(session.characterId);
});
