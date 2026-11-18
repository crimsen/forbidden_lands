<template>
  <div v-for="(_, key) in attributes" :key="key" class="row">
    <div class="col">{{ key }}</div>
    <AttributeComponent
      v-model="attributes[key]"
      :editing="editing"
      class="col-8"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import AttributeComponent from "./AttributeComponent.vue";

defineProps<{ editing: boolean }>();

const attributes = ref({
  Stärke: { value: 5, health: 0 },
  Geschicklichkeit: { value: 4, health: 0 },
  Verstand: { value: 2, health: 0 },
  Empathie: { value: 3, health: 0 }
});
</script>
