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
        :model-value="modelValue.health >= star"
        checked-icon="mdi-star-circle"
        unchecked-icon="mdi-star-circle-outline"
        @click="editing && onClick(star)"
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

const onClick = (value: number) => {
  if (value <= modelValue.value.health) {
    modelValue.value.health -= 1;
  } else {
    modelValue.value.health += 1;
  }
};
</script>
