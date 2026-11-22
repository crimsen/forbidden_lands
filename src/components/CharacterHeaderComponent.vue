<template>
  <div>
    <div class="row items-center q-gutter-sm">
      <div class="col">
        <q-input
          v-if="editing"
          v-model="store.name"
          label="Name"
          dense
          outlined
        />
        <div v-else class="text-h5">{{ store.name || "–" }}</div>
      </div>
      <div class="col-auto">
        <ExperienceComponent />
      </div>
      <div class="col-auto">
        <WillpowerComponent />
      </div>
      <div class="col-auto">
        <ReputationComponent />
      </div>
      <div class="col-auto">
        <MoneyComponent />
      </div>
    </div>
    <div class="row q-col-gutter-sm q-mt-xs">
      <div class="col">
        <div class="text-caption text-grey-6">Volk</div>
        <q-select
          v-if="editing"
          v-model="store.kin"
          :options="catalog.kinOptions"
          dense
          outlined
        />
        <div v-else class="text-body2">{{ store.kin || "–" }}</div>
      </div>
      <div class="col">
        <div class="text-caption text-grey-6">Beruf</div>
        <q-select
          v-if="editing"
          v-model="store.profession"
          :options="catalog.professionOptions"
          dense
          outlined
        />
        <div v-else class="text-body2">{{ store.profession || "–" }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";
import ExperienceComponent from "./ExperienceComponent.vue";
import MoneyComponent from "./MoneyComponent.vue";
import ReputationComponent from "./ReputationComponent.vue";
import WillpowerComponent from "./WillpowerComponent.vue";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();
const catalog = useCatalogStore();
</script>
