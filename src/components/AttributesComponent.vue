<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Attribute</div>
    <div
      v-for="(attribute, name) in store.attributes"
      :key="name"
      class="row items-center"
    >
      <div class="col">{{ name }}</div>
      <AttributeComponent
        :model-value="attribute"
        :editing="editing"
        class="col-8"
        @update:model-value="store.attributes[name] = $event"
      />
      <RollButton
        :attribute="name"
        :attribute-value="attribute.value"
        :attribute-health="attribute.health"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import AttributeComponent from "./AttributeComponent.vue";
import RollButton from "./RollButton.vue";
import { useCharacterStore } from "@/stores/character";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();
</script>
