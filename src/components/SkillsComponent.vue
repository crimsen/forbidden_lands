<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Fertigkeiten</div>
      <div class="col-auto row items-center no-wrap">
        <span class="text-caption text-grey-6 q-mr-xs">EP</span>
        <q-input
          v-if="editing"
          v-model.number="store.xp"
          type="number"
          dense
          outlined
          style="width: 90px"
        />
        <span v-else class="text-body2">{{ store.xp }}</span>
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
        :attribute="row.attribute"
        :attribute-value="attributeValue(row)"
        :attribute-health="attributeHealth(row)"
        @confirm="store.confirmSkill(row.name)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from "vue";
import SkillComponent from "./SkillComponent.vue";
import {
  skillRaiseTotal,
  type SkillAttribute,
  type SkillRow
} from "@/model/skill";
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";

const props = defineProps<{ editing: boolean }>();

const store = useCharacterStore();
const catalog = useCatalogStore();

const attributes = computed(() => catalog.attributes);

const rowsByAttribute = (attribute: SkillAttribute) =>
  store.skills.filter(row => row.attribute === attribute);

const attributeValue = (row: SkillRow) =>
  store.attributes[row.attribute]?.value ?? 0;

const attributeHealth = (row: SkillRow) =>
  store.attributes[row.attribute]?.health ?? 0;

// für andere Zeilen schon verplante EP abziehen, damit man EP nicht doppelt vergibt
const xpFor = (row: SkillRow) =>
  store.skills
    .filter(other => other !== row)
    .reduce(
      (sum, other) => sum + skillRaiseTotal(other.value, other.draft),
      store.xp
    );

// Beim Moduswechsel offene Steigerungen verwerfen und draft an value angleichen
watch(
  () => props.editing,
  () => store.skills.forEach(row => (row.draft = row.value))
);
</script>
