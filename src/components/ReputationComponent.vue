<template>
  <div class="sheet-stat">
    <span class="sheet-stat__label">REP</span>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-minus"
      aria-label="Reputationspunkt ausgeben"
      :disable="store.reputation <= 0"
      @click="store.spendReputation()"
    >
      <q-tooltip>Reputationspunkt ausgeben</q-tooltip>
    </q-btn>
    <span class="sheet-stat__value">{{ store.reputation }}</span>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-plus"
      aria-label="Reputationspunkt erhalten"
      @click="store.gainReputation()"
    >
      <q-tooltip>Reputationspunkt erhalten</q-tooltip>
    </q-btn>
  </div>
</template>

<script setup lang="ts">
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();
</script>
