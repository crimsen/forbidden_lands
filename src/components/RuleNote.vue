<template>
  <q-banner dense class="bg-grey-2 text-grey-9 q-mb-md rounded-borders">
    <div v-for="rule in rules" :key="rule" class="text-caption">
      • {{ rule }}
    </div>
  </q-banner>
</template>

<script setup lang="ts">
defineProps<{ rules: string[] }>();
</script>
