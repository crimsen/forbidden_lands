import { defineBoot } from "#q-app";
import { seedRuleset, type Ruleset } from "@/model/ruleset";
import { useCatalogStore } from "@/stores/catalog";
import { useCharactersStore } from "@/stores/characters";
import {
  createTauriBridgeRepository,
  createTauriCharacterRepository,
  createTauriPictureRepository,
  createTauriRulesetRepository,
  createTauriSettingsRepository,
  createTauriSyncRepository,
  initialize
} from "@/infrastructure/tauri";
import { useSettingsStore } from "@/stores/settings";
import { useBridgeStore } from "@/stores/bridge";
import { useSyncStore } from "@/stores/sync";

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

  // App-weite Einstellungen (u. a. das Panel-Layout).
  const settings = useSettingsStore();
  settings.init({ settings: createTauriSettingsRepository() });
  await settings.load();

  // Owlbear-Bridge: nur verbinden, der Verbindungsaufbau läuft im Hintergrund.
  useBridgeStore().init({ bridge: createTauriBridgeRepository() });

  // Charakter erst danach: die Startwerte kommen aus dem geladenen Regelwerk.
  const characters = useCharactersStore();
  characters.init({
    characters: createTauriCharacterRepository(rulesetRevisionId),
    pictures: createTauriPictureRepository()
  });

  // Zuletzt geöffneten Charakter wiederherstellen; ohne Charakter bleibt die
  // Liste leer, dann zeigt die Oberfläche die Erstellen-Seite.
  await characters.refresh();
  const target =
    characters.items.find(entry => entry.id === session.characterId) ??
    characters.items[0];
  if (target) await characters.open(target.id);

  // Cloud-Sync: nur den Einrichtungsstatus laden, kein automatischer Abgleich.
  useSyncStore().init({ sync: createTauriSyncRepository() });
});
