<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Attribute</div>
    <div v-for="(attribute, name) in store.attributes" :key="name" class="row">
      <div class="col">{{ name }}</div>
      <AttributeComponent
        :model-value="attribute"
        :editing="editing"
        class="col-8"
        @update:model-value="store.attributes[name] = $event"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import AttributeComponent from "./AttributeComponent.vue";
import { useCharacterStore } from "@/stores/character";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();
</script>
