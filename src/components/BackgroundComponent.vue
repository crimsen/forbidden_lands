<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Hintergrund</div>
    <div v-for="field in fields" :key="field.key" class="q-mb-sm">
      <div class="text-caption text-grey-6">{{ field.label }}</div>
      <q-input
        v-if="editing"
        v-model="store[field.key]"
        type="textarea"
        autogrow
        outlined
        dense
      />
      <div v-else class="text-body2 text-multiline">
        {{ store[field.key] || "–" }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useCharacterStore } from "@/stores/character";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();

const fields = [
  { key: "pride", label: "Stolz" },
  { key: "darkSecret", label: "Dunkles Geheimnis" }
] as const;
</script>
