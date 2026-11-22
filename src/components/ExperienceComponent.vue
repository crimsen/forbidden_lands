<template>
  <div class="sheet-stat">
    <span class="sheet-stat__label">EP</span>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-minus"
      aria-label="Erfahrungspunkt ausgeben"
      :disable="store.xp <= 0"
      @click="store.spendExperience()"
    >
      <q-tooltip>Erfahrungspunkt ausgeben</q-tooltip>
    </q-btn>
    <span class="sheet-stat__value">{{ store.xp }}</span>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-plus"
      aria-label="Erfahrungspunkt erhalten"
      @click="store.gainExperience()"
    >
      <q-tooltip>Erfahrungspunkt erhalten</q-tooltip>
    </q-btn>
  </div>
</template>

<script setup lang="ts">
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();
</script>
