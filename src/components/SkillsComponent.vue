<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Fertigkeiten</div>
      <div class="col-auto row items-center no-wrap">
        <span class="text-caption text-grey-6 q-mr-xs">EP</span>
        <q-input
          v-if="editing"
          v-model.number="xp"
          type="number"
          dense
          outlined
          style="width: 90px"
        />
        <span v-else class="text-body2">{{ xp }}</span>
      </div>
    </div>

    <template v-for="attribute in attributes" :key="attribute">
      <div class="text-caption text-grey-6 q-mt-sm">{{ attribute }}</div>
      <SkillComponent
        v-for="row in rowsByAttribute(attribute)"
        :key="row.name"
        v-model:draft="row.draft"
        v-model:value="row.value"
        :name="row.name"
        :editing="editing"
        :xp="xpFor(row)"
        @confirm="confirm(row)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import SkillComponent from "./SkillComponent.vue";
import {
  SKILLS,
  skillRaiseTotal,
  type SkillAttribute,
  type SkillRow
} from "@/model/skill";

const props = defineProps<{ editing: boolean }>();

const attributes: SkillAttribute[] = [
  "Stärke",
  "Geschicklichkeit",
  "Verstand",
  "Empathie"
];

const xp = ref(0);
const rows = ref<SkillRow[]>(
  SKILLS.map(skill => ({ ...skill, draft: skill.value }))
);

const rowsByAttribute = (attribute: SkillAttribute) =>
  rows.value.filter(row => row.attribute === attribute);

// für andere Zeilen schon verplante EP abziehen, damit man EP nicht doppelt vergibt
const xpFor = (row: SkillRow) =>
  rows.value
    .filter(other => other !== row)
    .reduce(
      (sum, other) => sum + skillRaiseTotal(other.value, other.draft),
      xp.value
    );

const confirm = (row: SkillRow) => {
  xp.value -= skillRaiseTotal(row.value, row.draft);
  row.value = row.draft;
};

// Beim Moduswechsel offene Steigerungen verwerfen und draft an value angleichen
watch(
  () => props.editing,
  () => rows.value.forEach(row => (row.draft = row.value))
);
</script>
