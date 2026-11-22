<template>
  <div class="sheet-stat">
    <span class="sheet-stat__label">WP</span>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-minus"
      aria-label="Willenskraftpunkt ausgeben"
      :disable="store.willpower <= 0"
      @click="store.spendWillpower()"
    >
      <q-tooltip>Willenskraftpunkt ausgeben</q-tooltip>
    </q-btn>
    <span class="sheet-stat__value">{{ store.willpower }}</span>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-plus"
      aria-label="Willenskraftpunkt erhalten"
      @click="store.gainWillpower()"
    >
      <q-tooltip>Willenskraftpunkt erhalten</q-tooltip>
    </q-btn>
  </div>
</template>

<script setup lang="ts">
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();
</script>
