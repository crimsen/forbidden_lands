<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Bild</div>
    <div class="sheet-portrait">
      <q-img
        :src="store.picture"
        ratio="1"
        fit="contain"
        class="bg-grey-3 rounded-borders"
      >
        <template #error>
          <div class="absolute-full flex flex-center text-grey-6"
            >Kein Bild</div
          >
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
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { readImageAsDataUrl } from "@/model/image";
import { useCharacterStore } from "@/stores/character";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();
const file = ref<File | null>(null);

// Als Data-URL speichern — eine blob:-URL wäre nach einem Neustart ungültig.
watch(file, async value => {
  store.picture = value ? await readImageAsDataUrl(value) : undefined;
});
</script>
