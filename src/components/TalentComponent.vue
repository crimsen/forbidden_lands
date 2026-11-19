<template>
  <q-expansion-item v-if="row && talent" dense class="q-mb-xs">
    <template #header>
      <q-item-section>
        <div class="row items-center no-wrap full-width">
          <div class="col text-body2">{{ row.name }}</div>
          <div v-if="editing" class="col-auto row items-center no-wrap">
            <q-input
              :model-value="row.level"
              type="number"
              min="0"
              dense
              outlined
              style="width: 80px"
              @update:model-value="onEditLevel"
            />
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-delete"
              color="negative"
              @click.stop="store.removeTalent(row.name)"
            >
              <q-tooltip>Talent entfernen</q-tooltip>
            </q-btn>
          </div>
          <template v-else>
            <div
              class="col-auto q-mr-sm"
              :class="
                row.draft !== row.level ? 'text-primary text-weight-bold' : ''
              "
            >
              Stufe {{ row.draft }}
            </div>
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-plus"
              :disable="!canPlus"
              @click.stop="raiseDraft"
            >
              <q-tooltip v-if="canPlus">Kosten: {{ costNext }} EP</q-tooltip>
            </q-btn>
            <q-btn
              v-if="row.draft !== row.level"
              dense
              flat
              round
              size="sm"
              icon="mdi-undo"
              @click.stop="undoTalent"
            >
              <q-tooltip>Rückgängig</q-tooltip>
            </q-btn>
            <q-btn
              v-if="row.draft !== row.level"
              dense
              flat
              round
              size="sm"
              icon="mdi-check"
              color="positive"
              :disable="!canConfirm"
              @click.stop="store.confirmTalent(row.name)"
            >
              <q-tooltip>Bestätigen ({{ costTotal }} EP)</q-tooltip>
            </q-btn>
          </template>
        </div>
      </q-item-section>
    </template>

    <q-card flat>
      <q-card-section class="q-py-xs">
        <div
          v-for="level in talent.levels"
          :key="level.level"
          :class="level.level <= row.level ? 'text-body2' : 'text-grey-5'"
        >
          <span class="text-weight-medium">Stufe {{ level.level }}:</span>
          {{ level.effect }}
          <span v-if="level.level > row.level" class="text-italic">
            (noch nicht erlernt)
          </span>
        </div>
      </q-card-section>
    </q-card>
  </q-expansion-item>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { talentRaiseTotal } from "@/model/talents";
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";

const props = defineProps<{ talentName: string; editing: boolean }>();

const store = useCharacterStore();
const catalog = useCatalogStore();

const row = computed(() =>
  store.talents.find(candidate => candidate.name === props.talentName)
);
const talent = computed(() => catalog.findTalent(props.talentName));

const magicFactor = computed(() =>
  talent.value?.magical && !row.value?.hasTeacher ? 3 : 1
);

const costFor = (to: number) =>
  talentRaiseTotal(row.value?.level ?? 0, to, magicFactor.value);

const costNext = computed(() => costFor((row.value?.draft ?? 0) + 1));
const costTotal = computed(() => costFor(row.value?.draft ?? 0));

const canPlus = computed(
  () =>
    row.value !== undefined &&
    store.canRaiseTalent(props.talentName, row.value.draft + 1) &&
    store.xp >= costNext.value
);

const canConfirm = computed(
  () =>
    row.value !== undefined &&
    store.canRaiseTalent(props.talentName, row.value.draft) &&
    store.xp >= costTotal.value
);

const raiseDraft = () => {
  if (row.value) row.value.draft += 1;
};

const undoTalent = () => {
  if (row.value) row.value.draft = row.value.level;
};

const onEditLevel = (value: string | number | null) => {
  store.setTalentLevel(props.talentName, Number(value));
};
</script>
