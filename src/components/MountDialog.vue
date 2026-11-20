<template>
  <q-dialog v-model="open">
    <q-card style="min-width: 360px; max-width: 92vw">
      <q-card-section class="text-subtitle1">Neues Reittier</q-card-section>
      <q-card-section class="q-gutter-y-sm">
        <q-select
          v-model="animalName"
          :options="animalNames"
          label="Tier"
          dense
          outlined
        />
        <q-input v-model="name" label="Name" dense outlined />
      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat label="Abbrechen" v-close-popup />
        <q-btn
          color="primary"
          label="Hinzufügen"
          :disable="!animalName"
          @click="save"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { rideableAnimals } from "@/model/animals";
import { useCatalogStore } from "@/stores/catalog";

const emit = defineEmits<{ save: [animalName: string, name: string] }>();

const open = defineModel<boolean>({ required: true });

const catalog = useCatalogStore();

const animalNames = computed(() =>
  rideableAnimals(catalog.animals).map(animal => animal.name)
);

const animalName = ref("");
const name = ref("");

watch(open, value => {
  if (!value) return;
  animalName.value = animalNames.value[0] ?? "";
  name.value = "";
});

const save = () => {
  if (!animalName.value) return;
  emit("save", animalName.value, name.value);
  open.value = false;
};
</script>
