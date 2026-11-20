<template>
  <div class="row items-center q-pa-xs">
    <q-btn
      v-if="editing"
      flat
      dense
      round
      size="sm"
      icon="mdi-minus"
      :disable="modelValue.value <= 1"
      @click="modelValue.value--"
    />
    <div v-for="star in modelValue.value" :key="star">
      <q-checkbox
        :model-value="star <= modelValue.health"
        :color="star <= modelValue.health ? 'primary' : 'grey-5'"
        checked-icon="mdi-star-circle"
        unchecked-icon="mdi-star-circle-outline"
        @click="onClick(star)"
      />
    </div>
    <q-btn
      v-if="editing"
      flat
      dense
      round
      size="sm"
      icon="mdi-plus"
      @click="modelValue.value++"
    />
  </div>
</template>

<script setup lang="ts">
import type { Attribute } from "@/model";

defineProps<{ editing: boolean }>();

const modelValue = defineModel<Attribute>({ required: true });

// health zählt den erlittenen Schaden: 0 = gesund (alle Sterne grau),
// jeder gefärbte Stern ist ein Punkt Schaden.
const onClick = (star: number) => {
  modelValue.value.health = star > modelValue.value.health ? star : star - 1;
};
</script>
