<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Notizen</div>
    <q-editor v-model="store.notes" min-height="8rem" />
  </div>
</template>

<script setup lang="ts">
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();
</script>
