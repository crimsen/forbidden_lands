<template>
  <div class="row items-center no-wrap">
    <div class="text-caption text-grey-6 q-mr-xs">
      Geld
      <q-tooltip>10 Kupfer = 1 Silber, 10 Silber = 1 Gold</q-tooltip>
    </div>
    <q-input
      v-model.number="store.money.gold"
      type="number"
      min="0"
      label="G"
      dense
      outlined
      style="width: 72px"
      class="q-mr-xs"
    />
    <q-input
      v-model.number="store.money.silver"
      type="number"
      min="0"
      label="S"
      dense
      outlined
      style="width: 72px"
      class="q-mr-xs"
    />
    <q-input
      v-model.number="store.money.copper"
      type="number"
      min="0"
      label="K"
      dense
      outlined
      style="width: 72px"
      class="q-mr-xs"
    />
    <q-btn
      dense
      flat
      round
      size="sm"
      icon="mdi-swap-vertical"
      @click="store.normalizeMoney()"
    >
      <q-tooltip>Automatisch umrechnen</q-tooltip>
    </q-btn>
  </div>
</template>

<script setup lang="ts">
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();
</script>
