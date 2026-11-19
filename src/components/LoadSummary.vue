<template>
  <div class="q-mb-md">
    <div class="row items-center">
      <div class="col text-subtitle1">Traglast</div>
      <div
        class="col-auto"
        :class="overloaded ? 'text-negative text-weight-bold' : 'text-grey-8'"
      >
        {{ store.currentLoad }} / {{ store.capacity }} ({{
          store.remainingLoad
        }}
        frei)
      </div>
    </div>
    <q-linear-progress
      :value="ratio"
      :color="overloaded ? 'negative' : 'primary'"
      track-color="grey-4"
      size="10px"
      rounded
      class="q-mt-xs"
    />
    <div class="text-caption text-grey-6 q-mt-xs">
      Kapazität = Stärke × 2 ({{ strength }} × 2)
      <span v-if="packesel > 0"> + {{ packesel }} durch Packesel</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { packeselBonus } from "@/model/load";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

const strength = computed(() => store.attributes["Stärke"]?.value ?? 0);
const packesel = computed(() =>
  packeselBonus(store.talents.find(row => row.name === "Packesel")?.level ?? 0)
);
const overloaded = computed(() => store.remainingLoad < 0);
const ratio = computed(() =>
  store.capacity > 0 ? Math.min(1, store.currentLoad / store.capacity) : 1
);
</script>
