<template>
  <q-page class="flex flex-center">
    <q-card style="min-width: 320px; max-width: 90vw">
      <q-card-section>
        <div class="text-h6">Neuer Charakter</div>
        <div class="text-caption text-grey-6">
          Der Regelsatz-Assistent folgt später — hier reicht vorerst der Name.
        </div>
      </q-card-section>

      <q-card-section>
        <q-input
          v-model="name"
          label="Name"
          autofocus
          dense
          outlined
          @keyup.enter="create"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          color="primary"
          label="Charakter erstellen"
          :disable="!name.trim()"
          @click="create"
        />
      </q-card-actions>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useCharactersStore } from "@/stores/characters";

const characters = useCharactersStore();
const name = ref("");

const create = () => {
  const trimmed = name.value.trim();
  if (!trimmed) return;
  void characters.create(trimmed);
};
</script>
