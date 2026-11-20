import { defineBoot } from "#q-app";
import { seedRuleset, type Ruleset } from "@/model/ruleset";
import { useCatalogStore } from "@/stores/catalog";
import { useCharacterStore } from "@/stores/character";
import {
  createTauriCharacterRepository,
  createTauriPictureRepository,
  createTauriRulesetRepository,
  initialize
} from "@/infrastructure/tauri";
import { hydrateCharacter, hydratePicture } from "@/infrastructure/persistence";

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
  const catalog = useCatalogStore();
  catalog.hydrate(ruleset);

  // Charakter erst danach: die Startwerte kommen aus dem geladenen Regelwerk.
  const characters = createTauriCharacterRepository(rulesetRevisionId);
  const character = useCharacterStore();
  await hydrateCharacter(character, characters, session.characterId);
  character.reconcileAttributes(catalog.attributes);
  await hydratePicture(
    character,
    createTauriPictureRepository(),
    session.characterId
  );
  // Listeneintrag auch für Charaktere aus älteren Versionen anlegen.
  await characters.ensure(
    session.characterId,
    character.name || "Neuer Charakter"
  );
});
