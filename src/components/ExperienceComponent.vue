<template>
  <div class="row items-center no-wrap">
    <div class="text-caption text-grey-6 q-mr-sm">EP</div>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-minus"
      :disable="store.xp <= 0"
      @click="store.spendExperience()"
    >
      <q-tooltip>Erfahrungspunkt ausgeben</q-tooltip>
    </q-btn>
    <div class="text-h6 text-weight-medium q-px-sm">{{ store.xp }}</div>
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-plus"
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
