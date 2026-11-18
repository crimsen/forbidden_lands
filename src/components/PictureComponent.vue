<template>
  <q-img :src="src" ratio="1" class="bg-grey-3 rounded-borders">
    <template #error>
      <div class="absolute-full flex flex-center text-grey-6"> Kein Bild </div>
    </template>
  </q-img>
</template>

<script setup lang="ts">
defineProps<{ src?: string }>();
</script>
