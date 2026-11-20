<template>
  <div class="row items-center no-wrap">
    <div class="text-caption text-grey-6 q-mr-sm">REP</div>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-minus"
      :disable="store.reputation <= 0"
      @click="store.spendReputation()"
    >
      <q-tooltip>Reputationspunkt ausgeben</q-tooltip>
    </q-btn>
    <div class="text-h6 text-weight-medium q-px-sm">{{ store.reputation }}</div>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-plus"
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
