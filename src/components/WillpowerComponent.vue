<template>
  <div class="row items-center no-wrap">
    <div class="text-caption text-grey-6 q-mr-sm">WP</div>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-minus"
      :disable="store.willpower <= 0"
      @click="store.spendWillpower()"
    >
      <q-tooltip>Willenskraftpunkt ausgeben</q-tooltip>
    </q-btn>
    <div class="text-h6 text-weight-medium q-px-sm">{{ store.willpower }}</div>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-plus"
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
