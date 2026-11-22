import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { seedRuleset, type Ruleset } from "@/model/ruleset";
import { findTalent, kinTalentFor, learnableTalents } from "@/model/talents";
import { findAnimal } from "@/model/animals";
import { availableSpells, findSpell } from "@/model/spells";
import { STATES } from "@/model/states";
import { initialWeapons } from "@/model/weapons";

/**
 * Stammdaten (Regelwerk) zur Laufzeit. Startet mit dem TS-Seed und wird beim
 * Boot durch das in der Datenbank gespeicherte Regelwerk ersetzt.
 */
export const useCatalogStore = defineStore("catalog", () => {
  const ruleset = ref<Ruleset>(seedRuleset());

  const attributes = computed(() => ruleset.value.attributes);
  const weapons = computed(() => ruleset.value.weapons);
  const armor = computed(() => ruleset.value.armor);
  const items = computed(() => ruleset.value.items);
  const consumables = computed(() => ruleset.value.consumables);
  const animals = computed(() => ruleset.value.animals);
  const talents = computed(() => ruleset.value.talents);
  const spells = computed(() => ruleset.value.spells);
  const spellDisciplines = computed(() => ruleset.value.spellDisciplines);
  // Zustände müssen immer vorhanden sein: notfalls aus dem statischen Seed.
  const states = computed(() =>
    ruleset.value.states.length ? ruleset.value.states : STATES
  );
  const skills = computed(() => ruleset.value.skills);
  const kinOptions = computed(() => ruleset.value.kinOptions);
  const professionOptions = computed(() => ruleset.value.professionOptions);

  /** Ersetzt die Stammdaten durch das geladene Regelwerk. */
  const hydrate = (next: Ruleset) => {
    ruleset.value = next;
  };

  // Dünne, gebundene Wrapper um die reinen Modellfunktionen.
  const findTalentIn = (name: string) => findTalent(talents.value, name);
  const kinTalentForKin = (kin: string) => kinTalentFor(talents.value, kin);
  const learnableTalentsFor = (profession: string, advanced: boolean) =>
    learnableTalents(talents.value, profession, advanced);
  const findAnimalIn = (name: string) => findAnimal(animals.value, name);
  const findSpellIn = (name: string) => findSpell(spells.value, name);
  const availableSpellsFor = (ranks: Record<string, number>) =>
    availableSpells(spells.value, ranks);
  const startingWeapons = () => initialWeapons(weapons.value);

  return {
    ruleset,
    attributes,
    weapons,
    armor,
    items,
    consumables,
    animals,
    talents,
    spells,
    spellDisciplines,
    states,
    skills,
    kinOptions,
    professionOptions,
    hydrate,
    findTalent: findTalentIn,
    kinTalentFor: kinTalentForKin,
    learnableTalents: learnableTalentsFor,
    findAnimal: findAnimalIn,
    findSpell: findSpellIn,
    availableSpells: availableSpellsFor,
    initialWeapons: startingWeapons
  };
});
