<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Beschreibung</div>
    <div v-for="field in fields" :key="field.key" class="q-mb-sm">
      <div class="text-caption text-grey-6">{{ field.label }}</div>
      <q-input
        v-if="editing"
        v-model="appearance[field.key]"
        type="textarea"
        autogrow
        outlined
        dense
      />
      <div v-else class="text-body2">{{ appearance[field.key] || "–" }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { Appearance } from "@/model";

defineProps<{ editing: boolean }>();

const fields = [
  { key: "face", label: "Gesicht" },
  { key: "body", label: "Körper" },
  { key: "clothing", label: "Kleidung" }
] as const;

const appearance = ref<Appearance>({ face: "", body: "", clothing: "" });
</script>
