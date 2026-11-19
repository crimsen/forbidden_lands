import { defineStore, acceptHMRUpdate } from "pinia";
import { computed, ref } from "vue";
import { SKILLS, skillRaiseTotal, type SkillRow } from "@/model/skill";
import {
  findTalent,
  kinTalentFor,
  talentRaiseTotal,
  type TalentRow
} from "@/model/talents";
import type { Appearance, Attribute, AttributeName } from "@/model";
import { initialWeapons, type Weapon } from "@/model/weapons";
import type { ArmorItem, ArmorPart } from "@/model/armor";
import type { GearItem } from "@/model/items";
import { carryCapacity, loadOf, packeselBonus } from "@/model/load";
import {
  FIXED_CONSUMABLES,
  consumableForItem,
  downgradeDie,
  upgradeDie,
  type Consumable
} from "@/model/consumables";
import { availableSpells, DISCIPLINE_TALENT } from "@/model/spells";

export const useCharacterStore = defineStore("character", () => {
  const name = ref("");
  const profession = ref("");
  const kin = ref("");

  const attributes = ref<Record<AttributeName, Attribute>>({
    Stärke: { value: 5, health: 0 },
    Geschicklichkeit: { value: 4, health: 0 },
    Verstand: { value: 2, health: 0 },
    Empathie: { value: 3, health: 0 }
  });

  const appearance = ref<Appearance>({ face: "", body: "", clothing: "" });
  const picture = ref<string>();
  const skills = ref<SkillRow[]>(
    SKILLS.map(skill => ({ ...skill, draft: skill.value }))
  );
  const xp = ref(0);

  const advancedMode = ref(false);
  const talents = ref<TalentRow[]>([]);
  const weapons = ref<Weapon[]>(initialWeapons());
  const armor = ref<Record<ArmorPart, ArmorItem | null>>({
    Kopf: null,
    Körper: null,
    Schild: null
  });
  const items = ref<GearItem[]>([]);
  const consumables = ref<Consumable[]>(
    FIXED_CONSUMABLES.map(name => ({ name, die: null }))
  );
  const willpower = ref(0);
  const spellbook = ref<string[]>([]);
  const notes = ref("");

  const kinTalent = computed(() => kinTalentFor(kin.value));

  const MAGIC_TALENT_NAMES = Object.values(DISCIPLINE_TALENT);

  const magicRanks = computed(() => {
    const ranks: Record<string, number> = {};
    for (const talentName of MAGIC_TALENT_NAMES) {
      ranks[talentName] =
        talents.value.find(row => row.name === talentName)?.level ?? 0;
    }
    return ranks;
  });

  const castableSpells = computed(() => availableSpells(magicRanks.value));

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
    const talent = findTalent(talentName);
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
    if (talentRow(talentName)) return;
    if (!canRaiseTalent(talentName, 1)) return;
    talents.value.push({ name: talentName, level: 0, draft: 1, hasTeacher });
  };

  const confirmTalent = (talentName: string) => {
    const row = talentRow(talentName);
    const talent = findTalent(talentName);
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

  const addWeapon = (weapon: Weapon) => {
    weapons.value.push(weapon);
  };

  const updateWeapon = (index: number, weapon: Weapon) => {
    weapons.value[index] = weapon;
  };

  const removeWeapon = (index: number) => {
    weapons.value.splice(index, 1);
  };

  const setArmor = (item: ArmorItem) => {
    armor.value[item.part] = item;
  };

  const clearArmor = (part: ArmorPart) => {
    armor.value[part] = null;
  };

  const ensureConsumable = (consumableName: string) => {
    let consumable = consumables.value.find(row => row.name === consumableName);
    if (!consumable) {
      consumable = { name: consumableName, die: null };
      consumables.value.push(consumable);
    }
    return consumable;
  };

  const addItem = (item: GearItem) => {
    const consumableName = consumableForItem(item.name);
    if (consumableName) {
      const consumable = ensureConsumable(consumableName);
      const steps = Math.max(1, item.quantity);
      for (let step = 0; step < steps; step++) {
        consumable.die = upgradeDie(consumable.die);
      }
      return;
    }
    items.value.push(item);
  };

  const updateItem = (index: number, item: GearItem) => {
    items.value[index] = item;
  };

  const removeItem = (index: number) => {
    items.value.splice(index, 1);
  };

  const addConsumableUnit = (consumableName: string) => {
    const consumable = consumables.value.find(
      row => row.name === consumableName
    );
    if (consumable) consumable.die = upgradeDie(consumable.die);
  };

  const useConsumable = (consumableName: string) => {
    const consumable = consumables.value.find(
      row => row.name === consumableName
    );
    if (consumable) consumable.die = downgradeDie(consumable.die);
  };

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

  const addToSpellbook = (spellName: string) => {
    if (!spellbook.value.includes(spellName)) spellbook.value.push(spellName);
  };

  const removeFromSpellbook = (spellName: string) => {
    spellbook.value = spellbook.value.filter(name => name !== spellName);
  };

  // Traglast: doppelte Stärke + Talent-Bonus, minus alles Getragene
  const capacity = computed(() => {
    const strength = attributes.value["Stärke"]?.value ?? 0;
    const packesel =
      talents.value.find(row => row.name === "Packesel")?.level ?? 0;
    return carryCapacity(strength) + packeselBonus(packesel);
  });

  const currentLoad = computed(() => {
    const weaponLoad = weapons.value.reduce(
      (sum, weapon) => sum + loadOf(weapon.weight),
      0
    );
    const armorLoad = Object.values(armor.value).reduce(
      (sum, item) => sum + (item ? loadOf(item.weight) : 0),
      0
    );
    const itemLoad = items.value.reduce(
      (sum, item) => sum + loadOf(item.weight, item.quantity),
      0
    );
    const consumableLoad = consumables.value.filter(
      consumable => consumable.die !== null
    ).length;
    return weaponLoad + armorLoad + itemLoad + consumableLoad;
  });

  const remainingLoad = computed(() => capacity.value - currentLoad.value);

  return {
    name,
    profession,
    kin,
    attributes,
    appearance,
    picture,
    skills,
    xp,
    advancedMode,
    talents,
    weapons,
    armor,
    items,
    consumables,
    willpower,
    spellbook,
    notes,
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
    addItem,
    updateItem,
    removeItem,
    addConsumableUnit,
    useConsumable,
    gainWillpower,
    spendWillpower,
    gainExperience,
    spendExperience,
    addToSpellbook,
    removeFromSpellbook
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useCharacterStore, import.meta.hot));
}
