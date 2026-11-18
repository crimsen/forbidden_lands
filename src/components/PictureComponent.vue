<template>
  <q-img :src="src" ratio="1" class="bg-grey-3 rounded-borders">
    <template #error>
      <div class="absolute-full flex flex-center text-grey-6">Kein Bild</div>
    </template>
  </q-img>
  <q-file
    v-if="editing"
    v-model="file"
    label="Bild wählen"
    accept="image/*"
    dense
    outlined
    class="q-mt-sm"
  />
</template>

<script setup lang="ts">
import { ref, watch } from "vue";

defineProps<{ editing: boolean }>();

const src = defineModel<string>();
const file = ref<File | null>(null);

watch(file, value => {
  if (src.value?.startsWith("blob:")) URL.revokeObjectURL(src.value);
  src.value = value ? URL.createObjectURL(value) : undefined;
});
</script>
