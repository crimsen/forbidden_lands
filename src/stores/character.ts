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

  const kinTalent = computed(() => kinTalentFor(kin.value));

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

  const addItem = (item: GearItem) => {
    items.value.push(item);
  };

  const updateItem = (index: number, item: GearItem) => {
    items.value[index] = item;
  };

  const removeItem = (index: number) => {
    items.value.splice(index, 1);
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
    return weaponLoad + armorLoad + itemLoad;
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
    kinTalent,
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
    removeItem
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useCharacterStore, import.meta.hot));
}
