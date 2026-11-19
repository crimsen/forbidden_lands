<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Verbrauchsgüter</div>
    <div
      v-for="entry in visibleConsumables"
      :key="entry.id"
      class="row items-center no-wrap q-py-xs"
    >
      <div class="col text-body2">{{ entry.data.name }}</div>
      <div class="col-auto text-center q-mr-sm">
        <span
          v-if="entry.data.die"
          class="text-h6 text-weight-medium text-primary"
        >
          {{ entry.data.die }}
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
        :disable="entry.data.die === null"
        @click="store.useConsumable(entry.id)"
      >
        <q-tooltip>Verwendung mit 1–2: eine Stufe senken</q-tooltip>
      </q-btn>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-plus"
        :disable="entry.data.die === 'W12'"
        @click="store.addConsumableUnit(entry.id)"
      >
        <q-tooltip>Einheit hinzufügen: eine Stufe erhöhen</q-tooltip>
      </q-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";

const store = useCharacterStore();
const catalog = useCatalogStore();

// Nahrung/Wasser immer, andere nur wenn vorhanden
const visibleConsumables = computed(() =>
  store.characterGear.consumables.filter(
    entry =>
      catalog.consumables.includes(entry.data.name) || entry.data.die !== null
  )
);
</script>
