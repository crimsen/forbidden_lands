<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Zustände</div>
    <div class="states-grid">
      <div
        v-for="state in states"
        :key="state.id"
        class="states-grid__item"
        :class="{ 'states-grid__item--active': isActive(state.id) }"
      >
        <q-btn
          round
          size="2.5rem"
          :icon="state.icon"
          :color="isActive(state.id) ? 'primary' : 'grey-6'"
          :unelevated="isActive(state.id)"
          :flat="!isActive(state.id)"
          :aria-label="`${state.name} ${isActive(state.id) ? 'deaktivieren' : 'aktivieren'}`"
          @click="store.toggleState(state.id)"
        >
          <q-tooltip>
            {{ isActive(state.id) ? "Deaktivieren" : "Aktivieren" }}
          </q-tooltip>
        </q-btn>
        <div class="text-subtitle2 q-mt-xs">{{ state.name }}</div>
        <div class="text-caption text-grey-6">{{ state.rule }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useCatalogStore } from "@/stores/catalog";
import { useCharacterStore } from "@/stores/character";

const catalog = useCatalogStore();
const store = useCharacterStore();

const states = computed(() => catalog.states);
const isActive = (id: string) => store.activeStates.includes(id);
</script>

<style scoped>
.states-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 1rem;
}

.states-grid__item {
  text-align: center;
}

.states-grid__item--active .text-subtitle2 {
  color: var(--q-primary);
}
</style>
