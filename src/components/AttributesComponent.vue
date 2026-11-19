<template>
  <div v-for="(_, key) in store.attributes" :key="key" class="row">
    <div class="col">{{ key }}</div>
    <AttributeComponent
      v-model="store.attributes[key]"
      :editing="editing"
      class="col-8"
    />
  </div>
</template>

<script setup lang="ts">
import AttributeComponent from "./AttributeComponent.vue";
import { useCharacterStore } from "@/stores/character";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();
</script>
