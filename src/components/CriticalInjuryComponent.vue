<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Kritische Verletzung</div>
      <q-btn
        dense
        flat
        round
        size="sm"
        :icon="editing ? 'mdi-check' : 'mdi-pencil'"
        :aria-label="editing ? 'Fertig' : 'Bearbeiten'"
        @click="editing = !editing"
      >
        <q-tooltip>{{ editing ? "Fertig" : "Bearbeiten" }}</q-tooltip>
      </q-btn>
    </div>
    <q-input
      v-if="editing"
      v-model="store.criticalInjury"
      type="textarea"
      autogrow
      outlined
      dense
    />
    <div v-else class="text-body2 text-multiline">
      {{ store.criticalInjury || "–" }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();
const editing = ref(false);
</script>
