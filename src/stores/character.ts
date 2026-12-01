import { defineStore, acceptHMRUpdate } from "pinia";
import { computed, ref } from "vue";
import { skillRaiseTotal, type SkillRow } from "@/model/skill";
import { talentRaiseTotal, type TalentRow } from "@/model/talents";
import type { Appearance, Attribute } from "@/model";
import {
  purchaseCostCopper,
  type CharacterSetup,
  type EquipmentPurchase,
  type EquipmentSetup,
  type GearCatalog
} from "@/model/creation";
import type { Weapon } from "@/model/weapons";
import {
  degradeArmorRating,
  type ArmorItem,
  type ArmorPart
} from "@/model/armor";
import type { GearItem } from "@/model/items";
import {
  applyConsumableUse,
  consumableForItem,
  downgradeDie,
  upgradeDie,
  type Consumable,
  type ResourceDie
} from "@/model/consumables";
import {
  applyAnimalStats,
  createEntry,
  gearSetLoad,
  locateEntry,
  mountFromAnimal,
  type GearEntry,
  type GearSet,
  type MountState
} from "@/model/gear";
import { carryCapacity, packeselBonus } from "@/model/load";
import { DISCIPLINE_TALENT } from "@/model/spells";
import { useCatalogStore } from "@/stores/catalog";

export const useCharacterStore = defineStore("character", () => {
  const catalog = useCatalogStore();

  const name = ref("");
  const profession = ref("");
  const kin = ref("");

  // Startwerte kommen aus dem Regelwerk; Attribute beginnen bei 0.
  const defaultAttributes = (): Record<string, Attribute> =>
    Object.fromEntries(
      catalog.attributes.map(name => [name, { value: 0, health: 0 }] as const)
    );

  const attributes = ref<Record<string, Attribute>>(defaultAttributes());

  /** Ergänzt Attribute, die im Regelwerk neu hinzugekommen sind. */
  const reconcileAttributes = (attributeNames: string[]) => {
    for (const attributeName of attributeNames) {
      if (!(attributeName in attributes.value)) {
        attributes.value[attributeName] = { value: 0, health: 0 };
      }
    }
  };

  const appearance = ref<Appearance>({ face: "", body: "", clothing: "" });
  const picture = ref<string>();
  const pride = ref("");
  const darkSecret = ref("");
  const defaultSkills = (): SkillRow[] =>
    catalog.skills.map(({ name, attribute }) => ({
      name,
      attribute,
      value: 0,
      draft: 0
    }));

  const skills = ref<SkillRow[]>(defaultSkills());
  const xp = ref(0);

  const advancedMode = ref(false);
  const talents = ref<TalentRow[]>([]);

  // Alles Getragene des Charakters: Waffen, Rüstung, Verbrauchsgüter, Ausrüstung
  const defaultGearSet = (): GearSet => ({
    weapons: catalog.initialWeapons().map(weapon => createEntry(weapon)),
    armor: [],
    consumables: catalog.consumables.map(consumableName =>
      createEntry<Consumable>({ name: consumableName, die: null })
    ),
    items: []
  });

  const characterGear = ref<GearSet>(defaultGearSet());
  const mounts = ref<MountState[]>([]);

  const willpower = ref(0);
  const reputation = ref(0);
  const naturalArmor = ref(0);
  const spellbook = ref<string[]>([]);
  const notes = ref("");
  const money = ref({ gold: 0, silver: 0, copper: 0 });
  const criticalInjury = ref("");
  const activeStates = ref<string[]>([]);
  const collapsedPanels = ref<string[]>([]);

  /** Setzt alles auf die Regelwerk-Defaults zurück (für einen neuen Charakter). */
  const reset = () => {
    name.value = "";
    profession.value = "";
    kin.value = "";
    attributes.value = defaultAttributes();
    appearance.value = { face: "", body: "", clothing: "" };
    picture.value = undefined;
    pride.value = "";
    darkSecret.value = "";
    skills.value = defaultSkills();
    xp.value = 0;
    advancedMode.value = false;
    talents.value = [];
    characterGear.value = defaultGearSet();
    mounts.value = [];
    willpower.value = 0;
    reputation.value = 0;
    naturalArmor.value = 0;
    spellbook.value = [];
    notes.value = "";
    money.value = { gold: 0, silver: 0, copper: 0 };
    criticalInjury.value = "";
    activeStates.value = [];
    collapsedPanels.value = [];
  };

  /** Überträgt das Ergebnis des Erstellungs-Wizards auf den Charakter. */
  const applySetup = (setup: CharacterSetup) => {
    reset();

    name.value = setup.name;
    kin.value = setup.kin;
    profession.value = setup.profession;
    advancedMode.value = setup.advancedMode;

    for (const [attributeName, value] of Object.entries(setup.attributes)) {
      const attribute = attributes.value[attributeName];
      if (attribute) attribute.value = value;
    }

    for (const row of skills.value) {
      row.value = setup.skills[row.name] ?? 0;
      row.draft = row.value;
    }

    if (setup.professionTalent) {
      const level = Math.max(1, setup.professionTalentLevel);
      talents.value.push({
        name: setup.professionTalent,
        level,
        draft: level,
        hasTeacher: false
      });
    }
    for (const choice of setup.generalTalents) {
      talents.value.push({
        name: choice.name,
        level: choice.level,
        draft: choice.level,
        hasTeacher: false
      });
    }

    pride.value = setup.pride;
    darkSecret.value = setup.darkSecret;
    appearance.value = { ...setup.appearance };
    reputation.value = setup.reputation;
    applyEquipment(setup.equipment);
  };

  const addPurchase = (
    purchase: EquipmentPurchase,
    gearCatalog: GearCatalog
  ) => {
    if (purchase.kind === "weapon") {
      const weapon = gearCatalog.weapons.find(
        row => row.name === purchase.name
      );
      if (weapon) addWeapon(weapon);
      return;
    }
    if (purchase.kind === "armor") {
      const armor = gearCatalog.armor.find(row => row.name === purchase.name);
      if (armor) setArmor(armor);
      return;
    }
    const item = gearCatalog.items.find(row => row.name === purchase.name);
    if (item) addItem(item);
  };

  /** Startausrüstung, Vorräte, Reittier und Restgeld aus dem Wizard. */
  const applyEquipment = (equipment: EquipmentSetup) => {
    const gearCatalog: GearCatalog = {
      weapons: catalog.weapons,
      armor: catalog.armor,
      items: catalog.items
    };

    for (const purchase of [...equipment.granted, ...equipment.bought]) {
      addPurchase(purchase, gearCatalog);
    }

    for (const supply of equipment.supplies) {
      setConsumableDie(supply.name, supply.die);
    }

    if (equipment.mount) {
      addMount();
      const mount = mounts.value.at(-1);
      if (mount) setMountAnimal(mount.id, equipment.mount);
    }

    const spent = equipment.bought.reduce(
      (total, purchase) => total + purchaseCostCopper(purchase, gearCatalog),
      0
    );
    setMoneyField("copper", equipment.rolledSilver * 10 - spent);
  };

  const kinTalent = computed(() => catalog.kinTalentFor(kin.value));

  const MAGIC_TALENT_NAMES = Object.values(DISCIPLINE_TALENT);

  const magicRanks = computed(() => {
    const ranks: Record<string, number> = {};
    for (const talentName of MAGIC_TALENT_NAMES) {
      ranks[talentName] =
        talents.value.find(row => row.name === talentName)?.level ?? 0;
    }
    return ranks;
  });

  const castableSpells = computed(() =>
    catalog.availableSpells(magicRanks.value)
  );

  // EP-Abzug und Übernahme an einer Stelle
  const confirmSkill = (skillName: string) => {
    const skill = skills.value.find(row => row.name === skillName);
    if (!skill) return;
    xp.value -= skillRaiseTotal(skill.value, skill.draft);
    skill.value = skill.draft;
  };

  const talentRow = (talentName: string) =>
    talents.value.find(row => row.name === talentName);

  // Voraussetzungen: Beruf (inkl. Advanced), Volk, Stufe nicht überspringen
  const canRaiseTalent = (talentName: string, targetLevel: number) => {
    const talent = catalog.findTalent(talentName);
    if (!talent || talent.category === "kin") return false;
    if (targetLevel < 1 || targetLevel > talent.levels.length) return false;
    if (
      talent.category === "profession" &&
      talent.requirement !== profession.value &&
      !advancedMode.value
    ) {
      return false;
    }
    const currentLevel = talentRow(talentName)?.level ?? 0;
    return targetLevel <= currentLevel + 1;
  };

  const learnTalent = (talentName: string, hasTeacher = false) => {
    const row = talentRow(talentName);
    // Stufe 0 = nicht erlernt: ein solcher Eintrag darf neu gelernt werden.
    if (row && (row.level > 0 || row.draft > 0)) return;
    if (!canRaiseTalent(talentName, 1)) return;
    if (row) {
      row.draft = 1;
      row.hasTeacher = hasTeacher;
    } else {
      talents.value.push({ name: talentName, level: 0, draft: 1, hasTeacher });
    }
  };

  const confirmTalent = (talentName: string) => {
    const row = talentRow(talentName);
    const talent = catalog.findTalent(talentName);
    if (!row || !talent) return;
    if (!canRaiseTalent(talentName, row.draft)) return;
    const factor = talent.magical && !row.hasTeacher ? 3 : 1;
    xp.value -= talentRaiseTotal(row.level, row.draft, factor);
    row.level = row.draft;
  };

  // Editiermodus: keine EP, aber dieselben Voraussetzungen
  const setTalentLevel = (talentName: string, level: number) => {
    const row = talentRow(talentName);
    if (!row) return;
    if (!Number.isFinite(level) || level < 0) return;
    if (level > row.level && !canRaiseTalent(talentName, level)) return;
    row.level = level;
    row.draft = level;
  };

  const removeTalent = (talentName: string) => {
    talents.value = talents.value.filter(row => row.name !== talentName);
  };

  // --- Ausrüstung ---------------------------------------------------------

  const addWeapon = (weapon: Weapon) => {
    characterGear.value.weapons.push(createEntry(weapon));
  };

  const updateWeapon = (id: string, weapon: Weapon) => {
    const entry = characterGear.value.weapons.find(row => row.id === id);
    if (entry) entry.data = weapon;
  };

  const removeWeapon = (id: string) => {
    characterGear.value.weapons = characterGear.value.weapons.filter(
      row => row.id !== id
    );
  };

  const setArmor = (item: ArmorItem) => {
    const equipped = characterGear.value.armor.find(
      row => row.equipped && row.data.part === item.part
    );
    if (equipped) {
      equipped.data = item;
    } else {
      characterGear.value.armor.push(createEntry(item));
    }
  };

  const clearArmor = (part: ArmorPart) => {
    characterGear.value.armor = characterGear.value.armor.filter(
      row => !(row.equipped && row.data.part === part)
    );
  };

  /** Rüstungsabnutzung: senkt den Rüstungsschutz eines Teils (nicht unter 0). */
  const degradeArmor = (id: string, amount: number) => {
    const entry = characterGear.value.armor.find(row => row.id === id);
    if (entry)
      entry.data.rating = degradeArmorRating(entry.data.rating, amount);
  };

  const ensureConsumable = (consumableName: string) => {
    let entry = characterGear.value.consumables.find(
      row => row.data.name === consumableName
    );
    if (!entry) {
      entry = createEntry<Consumable>({ name: consumableName, die: null });
      characterGear.value.consumables.push(entry);
    }
    return entry;
  };

  /** Setzt den Ressourcenwürfel eines Verbrauchsguts (legt es bei Bedarf an). */
  const setConsumableDie = (consumableName: string, die: ResourceDie) => {
    ensureConsumable(consumableName).data.die = die;
  };

  const addItem = (item: GearItem) => {
    const consumableName = consumableForItem(item.name);
    if (consumableName) {
      const consumable = ensureConsumable(consumableName);
      const steps = Math.max(1, item.quantity);
      for (let step = 0; step < steps; step++) {
        consumable.data.die = upgradeDie(consumable.data.die);
      }
      return;
    }
    characterGear.value.items.push(createEntry(item));
  };

  const updateItem = (id: string, item: GearItem) => {
    const entry = characterGear.value.items.find(row => row.id === id);
    if (entry) entry.data = item;
  };

  const removeItem = (id: string) => {
    characterGear.value.items = characterGear.value.items.filter(
      row => row.id !== id
    );
  };

  const addConsumableUnit = (id: string) => {
    const entry = characterGear.value.consumables.find(row => row.id === id);
    if (entry) entry.data.die = upgradeDie(entry.data.die);
  };

  const useConsumable = (id: string) => {
    const entry = characterGear.value.consumables.find(row => row.id === id);
    if (entry) entry.data.die = downgradeDie(entry.data.die);
  };

  /** Verwendung mit gewürfeltem Wert: nur bei 1 oder 2 eine Stufe senken. */
  const useConsumableRoll = (id: string, value: number) => {
    const entry = characterGear.value.consumables.find(row => row.id === id);
    if (entry) entry.data.die = applyConsumableUse(entry.data.die, value);
  };

  const addItemToCarrier = (item: GearItem, carrierId: string) => {
    if (carrierId === "character") {
      addItem(item);
      return;
    }
    const mount = mounts.value.find(row => row.id === carrierId);
    if (mount) mount.gear.items.push(createEntry(item, false));
  };

  const removeEntry = (id: string, carrierId = "character") => {
    const set =
      carrierId === "character"
        ? characterGear.value
        : mounts.value.find(row => row.id === carrierId)?.gear;
    if (!set) return;
    const loc = locateEntry(set, id);
    if (!loc) return;
    const list = set[loc.key] as GearEntry<unknown>[];
    list.splice(loc.index, 1);
  };

  // Ausrüsten nur im eigenen Inventar (Reittiere kennen den Modus nicht)
  const setEquipped = (id: string, equipped: boolean) => {
    const entry = characterGear.value.weapons.find(row => row.id === id);
    if (entry) {
      entry.equipped = equipped;
      return;
    }
    const armor = characterGear.value.armor.find(row => row.id === id);
    if (!armor) return;
    if (equipped) {
      // nur eine Rüstung pro Körperteil
      for (const other of characterGear.value.armor) {
        if (other !== armor && other.data.part === armor.data.part) {
          other.equipped = false;
        }
      }
    }
    armor.equipped = equipped;
  };

  const moveEntry = (from: GearSet, to: GearSet, id: string) => {
    const loc = locateEntry(from, id);
    if (!loc) return;
    const list = from[loc.key] as GearEntry<unknown>[];
    const [entry] = list.splice(loc.index, 1);
    if (!entry) return;
    entry.equipped = false;
    (to[loc.key] as GearEntry<unknown>[]).push(entry);
  };

  const moveToMount = (mountId: string, entryId: string) => {
    const mount = mounts.value.find(row => row.id === mountId);
    if (mount) moveEntry(characterGear.value, mount.gear, entryId);
  };

  const moveToCharacter = (mountId: string, entryId: string) => {
    const mount = mounts.value.find(row => row.id === mountId);
    if (mount) moveEntry(mount.gear, characterGear.value, entryId);
  };

  // Träger umstellen: egal ob von Charakter zu Reittier, zwischen Reittieren oder zurück
  const setCarrier = (entryId: string, carrierId: string) => {
    const target =
      carrierId === "character"
        ? characterGear.value
        : mounts.value.find(row => row.id === carrierId)?.gear;
    if (!target) return;
    const source = locateEntry(characterGear.value, entryId)
      ? characterGear.value
      : mounts.value.find(row => locateEntry(row.gear, entryId))?.gear;
    if (!source || source === target) return;
    moveEntry(source, target, entryId);
  };

  const addMount = (animalName?: string) => {
    const animal = animalName
      ? catalog.findAnimal(animalName)
      : (catalog.animals.find(row => row.rideable) ?? catalog.animals[0]);
    if (animal) mounts.value.push(mountFromAnimal(animal));
  };

  const removeMount = (mountId: string) => {
    mounts.value = mounts.value.filter(row => row.id !== mountId);
  };

  const renameMount = (mountId: string, mountName: string) => {
    const mount = mounts.value.find(row => row.id === mountId);
    if (mount) mount.name = mountName;
  };

  const setMountAnimal = (mountId: string, animalName: string) => {
    const mount = mounts.value.find(row => row.id === mountId);
    const animal = catalog.findAnimal(animalName);
    if (mount && animal) applyAnimalStats(mount, animal);
  };

  /** Ergänzt Reittiere aus alten Revisionen um Spielwerte und Tod-Status. */
  const reconcileMounts = () => {
    for (const mount of mounts.value) {
      if (!mount.strength) {
        const animal = catalog.findAnimal(mount.animalName);
        if (animal) {
          applyAnimalStats(mount, animal);
        } else {
          mount.strength = { value: 0, health: 0 };
          mount.agility = { value: 0, health: 0 };
          mount.movement = 0;
          mount.skills = "";
          mount.attack = "";
          mount.damage = "";
        }
      }
      mount.dead ??= false;
    }
  };

  const mountLoad = (mount: MountState) => gearSetLoad(mount.gear);

  const mountCapacity = (mount: MountState) =>
    carryCapacity(mount.strength.value);

  // --- Ressourcen ---------------------------------------------------------

  const gainWillpower = (amount = 1) => {
    willpower.value += amount;
  };

  const spendWillpower = (amount = 1) => {
    willpower.value = Math.max(0, willpower.value - amount);
  };

  const gainExperience = (amount = 1) => {
    xp.value += amount;
  };

  const spendExperience = (amount = 1) => {
    xp.value = Math.max(0, xp.value - amount);
  };

  const gainReputation = (amount = 1) => {
    reputation.value += amount;
  };

  const spendReputation = (amount = 1) => {
    reputation.value = Math.max(0, reputation.value - amount);
  };

  // Umrechnung immer 10: 10 Kupfer = 1 Silber, 10 Silber = 1 Gold
  const normalizeMoney = () => {
    const total =
      Math.max(0, money.value.gold) * 100 +
      Math.max(0, money.value.silver) * 10 +
      Math.max(0, money.value.copper);
    money.value.gold = Math.floor(total / 100);
    money.value.silver = Math.floor((total % 100) / 10);
    money.value.copper = total % 10;
  };

  const setMoneyField = (
    field: "gold" | "silver" | "copper",
    value: number
  ) => {
    money.value[field] =
      Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    normalizeMoney();
  };
  const addToSpellbook = (spellName: string) => {
    if (!spellbook.value.includes(spellName)) spellbook.value.push(spellName);
  };

  const removeFromSpellbook = (spellName: string) => {
    spellbook.value = spellbook.value.filter(name => name !== spellName);
  };

  const togglePanel = (panelId: string) => {
    collapsedPanels.value = collapsedPanels.value.includes(panelId)
      ? collapsedPanels.value.filter(id => id !== panelId)
      : [...collapsedPanels.value, panelId];
  };

  const toggleState = (stateId: string) => {
    activeStates.value = activeStates.value.includes(stateId)
      ? activeStates.value.filter(id => id !== stateId)
      : [...activeStates.value, stateId];
  };

  // Traglast des Charakters: doppelte Stärke + Talent-Bonus
  const capacity = computed(() => {
    const strength = attributes.value["Stärke"]?.value ?? 0;
    const packesel =
      talents.value.find(row => row.name === "Packesel")?.level ?? 0;
    return carryCapacity(strength) + packeselBonus(packesel);
  });

  const currentLoad = computed(() => gearSetLoad(characterGear.value));

  const remainingLoad = computed(() => capacity.value - currentLoad.value);

  return {
    name,
    profession,
    kin,
    attributes,
    reconcileAttributes,
    reset,
    applySetup,
    appearance,
    picture,
    pride,
    darkSecret,
    skills,
    xp,
    advancedMode,
    talents,
    characterGear,
    mounts,
    willpower,
    reputation,
    naturalArmor,
    spellbook,
    notes,
    money,
    criticalInjury,
    activeStates,
    collapsedPanels,
    togglePanel,
    toggleState,
    kinTalent,
    magicRanks,
    castableSpells,
    capacity,
    currentLoad,
    remainingLoad,
    confirmSkill,
    canRaiseTalent,
    learnTalent,
    confirmTalent,
    setTalentLevel,
    removeTalent,
    addWeapon,
    updateWeapon,
    removeWeapon,
    setArmor,
    clearArmor,
    degradeArmor,
    addItem,
    updateItem,
    removeItem,
    addConsumableUnit,
    useConsumable,
    useConsumableRoll,
    setConsumableDie,
    removeEntry,
    setEquipped,
    moveToMount,
    moveToCharacter,
    setCarrier,
    addItemToCarrier,
    addMount,
    removeMount,
    renameMount,
    setMountAnimal,
    reconcileMounts,
    mountLoad,
    mountCapacity,
    gainWillpower,
    spendWillpower,
    gainExperience,
    spendExperience,
    gainReputation,
    spendReputation,
    normalizeMoney,
    setMoneyField,
    addToSpellbook,
    removeFromSpellbook
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useCharacterStore, import.meta.hot));
}
