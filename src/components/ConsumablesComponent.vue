<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Verbrauchsgüter</div>
    <div
      v-for="consumable in visibleConsumables"
      :key="consumable.name"
      class="row items-center no-wrap q-py-xs"
    >
      <div class="col text-body2">{{ consumable.name }}</div>
      <div class="col-auto text-center q-mr-sm">
        <span
          v-if="consumable.die"
          class="text-h6 text-weight-medium text-primary"
        >
          {{ consumable.die }}
        </span>
        <span v-else class="text-grey-6">aufgebraucht</span>
        <q-tooltip class="text-body2">
          Bei jeder Verwendung würfeln: bei einer 1 oder 2 den Würfel eine Stufe
          senken. Bei 1–2 auf einem W6 ist der Vorrat aufgebraucht.
        </q-tooltip>
      </div>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-minus"
        :disable="consumable.die === null"
        @click="store.useConsumable(consumable.name)"
      >
        <q-tooltip>Verwendung mit 1–2: eine Stufe senken</q-tooltip>
      </q-btn>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-plus"
        :disable="consumable.die === 'W12'"
        @click="store.addConsumableUnit(consumable.name)"
      >
        <q-tooltip>Einheit hinzufügen: eine Stufe erhöhen</q-tooltip>
      </q-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { FIXED_CONSUMABLES } from "@/model/consumables";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

// Nahrung/Wasser immer, Pfeile/Fackeln nur wenn vorhanden
const visibleConsumables = computed(() =>
  store.consumables.filter(
    consumable =>
      FIXED_CONSUMABLES.includes(consumable.name) || consumable.die !== null
  )
);
</script>
