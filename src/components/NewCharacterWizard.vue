<template>
  <q-page class="flex flex-center q-pa-md">
    <q-card style="width: 680px; max-width: 94vw">
      <q-card-section class="row items-center">
        <div class="col">
          <div class="text-h6">Neuer Charakter</div>
          <div class="text-caption text-grey-6">
            Nach den Regeln der Charaktererschaffung.
          </div>
        </div>
        <q-toggle
          v-model="advanced"
          dense
          color="warning"
          label="Advanced (nur warnen)"
          class="col-auto"
        >
          <q-tooltip>
            Aus: ein Schritt lässt sich erst weiter, wenn er regelkonform ist.
            An: alles ist erlaubt, Verstöße werden nur angezeigt.
          </q-tooltip>
        </q-toggle>
      </q-card-section>

      <q-separator />

      <q-stepper
        v-model="step"
        flat
        animated
        keep-alive
        :header-nav="false"
        color="primary"
      >
        <q-step :name="0" title="Volk" :done="step > 0">
          <RuleNote :rules="STEP_RULES.Volk" />
          <q-list>
            <q-item v-for="kin in kinOptions" :key="kin" tag="label">
              <q-item-section avatar>
                <q-radio v-model="draft.kin" :val="kin" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ kin }}</q-item-label>
                <q-item-label caption>
                  Hauptattribut {{ KIN_ATTRIBUTES[kin] }} · Volkstalent
                  {{ catalog.kinTalentFor(kin)?.name ?? "–" }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-step>

        <q-step :name="1" title="Beruf" :done="step > 1">
          <RuleNote :rules="STEP_RULES.Beruf" />
          <q-list>
            <q-item
              v-for="profession in PROFESSIONS"
              :key="profession.name"
              tag="label"
            >
              <q-item-section avatar>
                <q-radio v-model="draft.profession" :val="profession.name" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ profession.name }}</q-item-label>
                <q-item-label caption>
                  Hauptattribut {{ profession.attribute }} ·
                  {{ profession.skills.join(", ") }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
          <div class="text-caption text-grey-6 q-mt-md">
            Die Berufsfertigkeiten sind nur ein Angebot: sie dürfen bei der
            Verteilung bis Stufe 3 steigen, alle anderen bis Stufe 1.
          </div>
        </q-step>

        <q-step :name="2" title="Alter" :done="step > 2">
          <RuleNote :rules="STEP_RULES.Alter" />
          <div v-if="ageRange" class="text-caption text-grey-6 q-mb-sm">
            Altersgrenzen ({{ draft.kin }}): jung {{ ageRange.young }} ·
            erwachsen {{ ageRange.grown }} · alt {{ ageRange.old }}
          </div>
          <q-list>
            <q-item v-for="age in ageOptions" :key="age" tag="label">
              <q-item-section avatar>
                <q-radio v-model="draft.age" :val="age" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ age }}</q-item-label>
                <q-item-label caption>
                  {{ AGE_STEPS[age].attributePoints }} Attributpunkte ·
                  {{ AGE_STEPS[age].skillPoints }} Fertigkeitspunkte ·
                  {{ AGE_STEPS[age].generalTalentPoints }} allgemeine Talente ·
                  Reputation {{ AGE_STEPS[age].reputation }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-step>

        <q-step :name="3" title="Attribute" :done="step > 3">
          <RuleNote :rules="STEP_RULES.Attribute" />
          <div
            class="text-caption q-mb-sm"
            :class="
              off(attributesUsed, attributePoints)
                ? 'text-negative'
                : 'text-grey-6'
            "
          >
            {{ attributesUsed }} / {{ attributePoints }} Punkte verteilt
          </div>
          <div
            v-for="attribute in catalog.attributes"
            :key="attribute"
            class="row items-center q-pa-xs"
          >
            <div class="col">
              {{ attribute }}
              <span class="text-caption text-grey-6">
                · höchstens
                {{ attributeCap(draft.kin, draft.profession, attribute) }}
              </span>
            </div>
            <div class="col-auto row items-center no-wrap">
              <q-btn
                dense
                flat
                round
                size="sm"
                icon="mdi-minus"
                @click="adjustAttribute(attribute, -1)"
              />
              <div class="text-h6 text-weight-medium q-px-sm">
                {{ draft.attributes[attribute] ?? 0 }}
              </div>
              <q-btn
                dense
                flat
                round
                size="sm"
                icon="mdi-plus"
                @click="adjustAttribute(attribute, 1)"
              />
            </div>
          </div>
        </q-step>

        <q-step :name="4" title="Fertigkeiten" :done="step > 4">
          <RuleNote :rules="STEP_RULES.Fertigkeiten" />
          <div
            class="text-caption q-mb-sm"
            :class="
              off(skillsUsed, skillPoints) ? 'text-negative' : 'text-grey-6'
            "
          >
            {{ skillsUsed }} / {{ skillPoints }} Punkte verteilt
          </div>
          <template v-for="attribute in catalog.attributes" :key="attribute">
            <div class="text-caption text-grey-6 q-mt-sm">{{ attribute }}</div>
            <div
              v-for="skill in skillsOf(attribute)"
              :key="skill.name"
              class="row items-center q-pa-xs"
            >
              <div class="col">
                {{ skill.name }}
                <span class="text-caption text-grey-6">
                  · {{ skill.attribute }}
                  {{ draft.attributes[skill.attribute] ?? 0 }}
                </span>
                <span
                  v-if="isProfessionSkill(skill.name)"
                  class="text-caption text-grey-6"
                >
                  · Beruf
                </span>
              </div>
              <div class="col-auto row items-center no-wrap">
                <q-btn
                  dense
                  flat
                  round
                  size="sm"
                  icon="mdi-minus"
                  @click="adjustSkill(skill.name, -1)"
                />
                <div class="text-h6 text-weight-medium q-px-sm">
                  {{ draft.skills[skill.name] ?? 0 }}
                </div>
                <q-btn
                  dense
                  flat
                  round
                  size="sm"
                  icon="mdi-plus"
                  @click="adjustSkill(skill.name, 1)"
                />
              </div>
            </div>
          </template>
        </q-step>

        <q-step :name="5" title="Talente" :done="step > 5">
          <RuleNote :rules="STEP_RULES.Talente" />
          <div class="text-caption text-grey-6">Volkstalent (automatisch)</div>
          <q-expansion-item v-if="kinTalent" dense class="q-mb-md">
            <template #header>
              <q-item-section>
                <div class="text-body2">{{ kinTalent.name }}</div>
              </q-item-section>
            </template>
            <q-card flat>
              <q-card-section class="q-py-xs">
                <TalentDescription :talent="kinTalent" />
              </q-card-section>
            </q-card>
          </q-expansion-item>
          <div v-else class="text-body2 q-mb-md">–</div>

          <div class="row items-center">
            <div class="col text-caption text-grey-6">Berufstalent</div>
            <q-btn
              dense
              flat
              size="sm"
              :label="draft.professionTalent ? 'Anderes wählen' : 'Wählen'"
              @click="professionTalentDialog = true"
            />
            <q-btn-toggle
              v-model="draft.professionTalentLevel"
              dense
              unelevated
              size="sm"
              class="q-ml-sm"
              :disable="!draft.professionTalent"
              :options="[
                { label: '1', value: 1 },
                { label: '2', value: 2 }
              ]"
            />
          </div>
          <q-expansion-item v-if="professionTalent" dense class="q-mb-md">
            <template #header>
              <q-item-section>
                <div class="text-body2">{{ professionTalent.name }}</div>
              </q-item-section>
            </template>
            <q-card flat>
              <q-card-section class="q-py-xs">
                <TalentDescription
                  :talent="professionTalent"
                  :current-level="draft.professionTalentLevel"
                />
              </q-card-section>
            </q-card>
          </q-expansion-item>
          <div v-else class="text-caption text-grey-6 q-mb-md">
            Noch kein Berufstalent gewählt.
          </div>

          <div class="row items-center">
            <div class="col text-caption text-grey-6">Allgemeine Talente</div>
            <div
              class="col-auto text-caption"
              :class="
                off(generalUsed, generalPoints)
                  ? 'text-negative'
                  : 'text-grey-6'
              "
            >
              {{ generalUsed }} / {{ generalPoints }}
            </div>
          </div>
          <q-expansion-item
            v-for="row in generalTalentRows"
            :key="row.choice.name"
            dense
            class="q-mb-xs"
          >
            <template #header>
              <q-item-section>
                <div class="row items-center no-wrap full-width">
                  <div class="col text-body2">{{ row.choice.name }}</div>
                  <div class="col-auto row items-center no-wrap" @click.stop>
                    <q-btn-toggle
                      v-model="row.choice.level"
                      dense
                      unelevated
                      size="sm"
                      :options="[
                        { label: '1', value: 1 },
                        { label: '2', value: 2 }
                      ]"
                    />
                    <q-btn
                      dense
                      flat
                      round
                      size="sm"
                      icon="mdi-delete"
                      color="negative"
                      @click.stop="removeGeneralTalent(row.choice.name)"
                    />
                  </div>
                </div>
              </q-item-section>
            </template>
            <q-card flat>
              <q-card-section class="q-py-xs">
                <TalentDescription
                  :talent="row.talent"
                  :current-level="row.choice.level"
                />
              </q-card-section>
            </q-card>
          </q-expansion-item>
          <q-btn
            dense
            outline
            color="primary"
            icon="mdi-plus"
            label="Talent hinzufügen"
            :disable="!generalTalentOptions.length"
            class="q-mt-sm"
            @click="generalTalentDialog = true"
          />
        </q-step>

        <q-step :name="6" title="Stolz & Geheimnis" :done="step > 6">
          <RuleNote :rules="STEP_RULES['Stolz & Geheimnis']" />
          <div class="text-caption text-grey-6 q-mb-xs">Stolz</div>
          <q-input
            v-model="draft.pride"
            type="textarea"
            autogrow
            dense
            outlined
            class="q-mb-md"
          />
          <div class="text-caption text-grey-6 q-mb-xs">Dunkles Geheimnis</div>
          <q-input
            v-model="draft.darkSecret"
            type="textarea"
            autogrow
            dense
            outlined
          />
          <div class="text-caption text-grey-6 q-mt-md">
            Die beruflichen Vorschläge stehen nicht in der Regelquelle — hier
            ist Freitext. Beides kann später auf dem Bogen geändert werden.
          </div>
        </q-step>

        <q-step :name="7" title="Ausrüstung" :done="step > 7">
          <EquipmentStep
            :profession="draft.profession"
            :advanced="advanced"
            :equipment="draft.equipment"
          />
        </q-step>

        <q-step :name="8" title="Erscheinung & Name">
          <RuleNote :rules="STEP_RULES['Erscheinung & Name']" />
          <q-input
            v-model="draft.name"
            label="Name"
            dense
            outlined
            class="q-mb-md"
          />
          <div
            v-for="field in appearanceFields"
            :key="field.key"
            class="q-mb-sm"
          >
            <div class="text-caption text-grey-6">{{ field.label }}</div>
            <q-input
              v-model="draft.appearance[field.key]"
              type="textarea"
              autogrow
              dense
              outlined
            />
          </div>
        </q-step>
      </q-stepper>

      <q-banner
        v-if="stepViolations.length"
        dense
        :class="
          blocked ? 'bg-red-1 text-negative' : 'bg-orange-1 text-orange-9'
        "
      >
        <div v-for="text in stepViolations" :key="text">{{ text }}</div>
      </q-banner>

      <q-card-actions class="row items-center">
        <q-btn flat label="Abbrechen" @click="cancel" />
        <q-space />
        <q-btn v-if="step > 0" flat label="Zurück" @click="step--" />
        <q-btn
          v-if="step < LAST_STEP"
          color="primary"
          label="Weiter"
          :disable="blocked"
          @click="step++"
        />
        <q-btn
          v-else
          color="primary"
          label="Charakter erstellen"
          :disable="blocked"
          @click="finish"
        />
      </q-card-actions>
    </q-card>

    <q-dialog v-model="professionTalentDialog">
      <q-card style="min-width: 320px; max-width: 90vw">
        <q-card-section class="text-subtitle1"
          >Berufstalent wählen</q-card-section
        >
        <div class="q-px-md">
          <TalentPicker
            :talents="professionTalents"
            action-label="Wählen"
            @select="chooseProfessionTalent"
          />
        </div>
        <q-card-actions align="right">
          <q-btn flat label="Schließen" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="generalTalentDialog">
      <q-card style="min-width: 320px; max-width: 90vw">
        <q-card-section class="text-subtitle1"
          >Allgemeines Talent hinzufügen</q-card-section
        >
        <div class="q-px-md">
          <TalentPicker
            :talents="generalTalentOptions"
            action-label="Hinzufügen"
            @select="addGeneralTalent"
          />
        </div>
        <q-card-actions align="right">
          <q-btn flat label="Schließen" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import {
  AGE_STEPS,
  ageOptionsFor,
  ageStep,
  attributeCap,
  attributeViolations,
  ATTRIBUTE_MIN,
  KIN_AGE_RANGES,
  KIN_ATTRIBUTES,
  PROFESSIONS,
  professionSkills,
  requiredViolations,
  skillViolations,
  startingReputation,
  STEP_RULES,
  talentViolations,
  type AgeCategory,
  type CharacterSetup,
  type EquipmentPurchase,
  type TalentChoice
} from "@/model/creation";
import type { ResourceDie } from "@/model/consumables";
import EquipmentStep from "./EquipmentStep.vue";
import RuleNote from "./RuleNote.vue";
import TalentDescription from "./TalentDescription.vue";
import TalentPicker from "./TalentPicker.vue";
import { useCatalogStore } from "@/stores/catalog";
import { useCharactersStore } from "@/stores/characters";

const catalog = useCatalogStore();
const characters = useCharactersStore();

const LAST_STEP = 8;

const step = ref(0);
const advanced = ref(false);

const draft = reactive({
  kin: "",
  profession: "",
  age: "" as AgeCategory | "",
  attributes: Object.fromEntries(
    catalog.attributes.map(name => [name, ATTRIBUTE_MIN] as const)
  ) as Record<string, number>,
  skills: Object.fromEntries(
    catalog.skills.map(skill => [skill.name, 0] as const)
  ) as Record<string, number>,
  professionTalent: "",
  professionTalentLevel: 1,
  generalTalents: [] as TalentChoice[],
  pride: "",
  darkSecret: "",
  appearance: { face: "", body: "", clothing: "" },
  name: "",
  equipment: {
    rolledSilver: 0,
    granted: [] as EquipmentPurchase[],
    bought: [] as EquipmentPurchase[],
    supplies: [] as { name: string; die: ResourceDie }[],
    mount: ""
  }
});

const appearanceFields = [
  { key: "face", label: "Gesicht" },
  { key: "body", label: "Körper" },
  { key: "clothing", label: "Kleidung" }
] as const;

const kinOptions = computed(() => Object.keys(KIN_ATTRIBUTES));
const ageOptions = computed(() => ageOptionsFor(draft.kin));
const ageRange = computed(() => KIN_AGE_RANGES[draft.kin]);

// Elfen sind immer erwachsen — eine unzulässige Auswahl fällt weg.
watch(ageOptions, options => {
  if (draft.age && !options.includes(draft.age)) draft.age = "";
});

const skillsOf = (attribute: string) =>
  catalog.skills.filter(skill => skill.attribute === attribute);

const isProfessionSkill = (skill: string) =>
  professionSkills(draft.profession).includes(skill);

const kinTalent = computed(() => catalog.kinTalentFor(draft.kin));

const professionTalents = computed(() =>
  catalog.talents.filter(
    talent =>
      talent.category === "profession" &&
      talent.requirement === draft.profession
  )
);

const professionTalent = computed(() =>
  catalog.findTalent(draft.professionTalent)
);

const professionTalentDialog = ref(false);
const generalTalentDialog = ref(false);

const generalTalentOptions = computed(() =>
  catalog.talents
    .filter(talent => talent.category === "general")
    .filter(
      talent =>
        !draft.generalTalents.some(choice => choice.name === talent.name)
    )
);

/** Gewählte allgemeine Talente samt Stammdaten — für die Beschreibung. */
const generalTalentRows = computed(() =>
  draft.generalTalents.flatMap(choice => {
    const talent = catalog.findTalent(choice.name);
    return talent ? [{ choice, talent }] : [];
  })
);

const addGeneralTalent = (name: string) => {
  if (!name || draft.generalTalents.some(choice => choice.name === name))
    return;
  draft.generalTalents.push({ name, level: 1 });
  generalTalentDialog.value = false;
};

const removeGeneralTalent = (name: string) => {
  const index = draft.generalTalents.findIndex(choice => choice.name === name);
  if (index >= 0) draft.generalTalents.splice(index, 1);
};

const chooseProfessionTalent = (name: string) => {
  draft.professionTalent = name;
  draft.professionTalentLevel = 1;
  professionTalentDialog.value = false;
};

const adjustAttribute = (attribute: string, delta: number) => {
  draft.attributes[attribute] = Math.max(
    0,
    (draft.attributes[attribute] ?? 0) + delta
  );
};

const adjustSkill = (skill: string, delta: number) => {
  draft.skills[skill] = Math.max(0, (draft.skills[skill] ?? 0) + delta);
};

const sum = (values: Record<string, number>) =>
  Object.values(values).reduce((total, value) => total + value, 0);

const attributesUsed = computed(() => sum(draft.attributes));
const attributePoints = computed(
  () => ageStep(draft.age)?.attributePoints ?? 0
);
const skillsUsed = computed(() => sum(draft.skills));
const skillPoints = computed(() => ageStep(draft.age)?.skillPoints ?? 0);
const generalUsed = computed(
  () =>
    draft.generalTalents.reduce((total, choice) => total + choice.level, 0) +
    (draft.professionTalent ? Math.max(0, draft.professionTalentLevel - 1) : 0)
);
const generalPoints = computed(
  () => ageStep(draft.age)?.generalTalentPoints ?? 0
);

const off = (used: number, total: number) => used !== total;

const stepViolations = computed<string[]>(() => {
  switch (step.value) {
    case 0:
      return draft.kin ? [] : ["Kein Volk gewählt."];
    case 1:
      return draft.profession ? [] : ["Kein Beruf gewählt."];
    case 2:
      return draft.age ? [] : ["Kein Alter gewählt."];
    case 3:
      return attributeViolations(
        draft.kin,
        draft.profession,
        draft.age,
        draft.attributes
      );
    case 4:
      return skillViolations(draft.profession, draft.age, draft.skills);
    case 5:
      return talentViolations(
        draft.age,
        draft.professionTalent ? draft.professionTalentLevel : 0,
        draft.generalTalents
      );
    case 8:
      return [
        ...requiredViolations(draft.kin, draft.profession, draft.age),
        ...(draft.name.trim() ? [] : ["Kein Name angegeben."])
      ];
    default:
      return [];
  }
});

const blocked = computed(() =>
  step.value === LAST_STEP
    ? !draft.name.trim()
    : !advanced.value && stepViolations.value.length > 0
);

const buildSetup = (): CharacterSetup => ({
  name: draft.name.trim(),
  kin: draft.kin,
  profession: draft.profession,
  attributes: { ...draft.attributes },
  skills: { ...draft.skills },
  professionTalent: draft.professionTalent,
  professionTalentLevel: draft.professionTalentLevel,
  generalTalents: draft.generalTalents.map(choice => ({ ...choice })),
  pride: draft.pride,
  darkSecret: draft.darkSecret,
  appearance: { ...draft.appearance },
  reputation: startingReputation(draft.age),
  advancedMode: advanced.value,
  equipment: {
    rolledSilver: draft.equipment.rolledSilver,
    granted: draft.equipment.granted.map(entry => ({ ...entry })),
    bought: draft.equipment.bought.map(entry => ({ ...entry })),
    supplies: draft.equipment.supplies.map(entry => ({ ...entry })),
    mount: draft.equipment.mount
  }
});

const finish = () => {
  void characters.create(draft.name.trim(), buildSetup());
};

const cancel = () => {
  characters.cancelCreate();
};
</script>
