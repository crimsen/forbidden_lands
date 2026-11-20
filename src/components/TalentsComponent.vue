<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Talente</div>
      <q-btn dense flat icon="mdi-plus" label="Neu" @click="dialog = true" />
    </div>

    <div v-if="editing" class="q-mb-sm">
      <q-toggle
        v-model="store.advancedMode"
        dense
        label="Advanced-Modus (fremde Berufstalente)"
      />
    </div>

    <q-expansion-item v-if="store.kinTalent" dense class="q-mb-xs">
      <template #header>
        <q-item-section>
          <div class="row items-center no-wrap full-width">
            <div class="col text-body2">{{ store.kinTalent.name }}</div>
            <div class="col-auto text-grey-6">Volkstalent · Stufe 1</div>
          </div>
        </q-item-section>
      </template>
      <q-card flat>
        <q-card-section class="q-py-xs">
          <div
            v-for="level in store.kinTalent.levels"
            :key="level.level"
            class="text-body2"
          >
            <span class="text-weight-medium">Stufe {{ level.level }}:</span>
            {{ level.effect }}
          </div>
        </q-card-section>
      </q-card>
    </q-expansion-item>

    <TalentComponent
      v-for="row in visibleTalents"
      :key="row.name"
      :talent-name="row.name"
      :editing="editing"
    />

    <div v-if="!visibleTalents.length" class="text-caption text-grey-6">
      Noch keine Talente gelernt.
    </div>

    <q-dialog v-model="dialog">
      <q-card style="min-width: 320px; max-width: 90vw">
        <q-card-section class="text-subtitle1"
          >Neues Talent lernen</q-card-section
        >
        <q-input
          v-model="search"
          label="Filter"
          dense
          outlined
          clearable
          debounce="0"
          class="q-mx-md q-mb-sm"
        >
          <template #prepend>
            <q-icon name="mdi-magnify" />
          </template>
        </q-input>
        <q-list separator style="max-height: 60vh" class="scroll">
          <q-item v-for="talent in options" :key="talent.name">
            <q-item-section>
              <q-item-label>{{ talent.name }}</q-item-label>
              <q-item-label caption>
                {{
                  talent.category === "general"
                    ? "Allgemein"
                    : talent.requirement
                }}
              </q-item-label>
            </q-item-section>
            <q-item-section side>
              <template v-if="talent.magical">
                <q-btn
                  dense
                  flat
                  size="sm"
                  label="mit Lehrer"
                  @click="learn(talent.name, true)"
                />
                <q-btn
                  dense
                  flat
                  size="sm"
                  color="warning"
                  label="ohne (×3)"
                  @click="learn(talent.name, false)"
                />
              </template>
              <q-btn
                v-else
                dense
                flat
                size="sm"
                label="Lernen"
                @click="learn(talent.name, false)"
              />
            </q-item-section>
          </q-item>
        </q-list>
        <q-card-actions align="right">
          <q-btn flat label="Schließen" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import TalentComponent from "./TalentComponent.vue";
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();
const catalog = useCatalogStore();
const dialog = ref(false);
const search = ref("");

// Stufe 0 = nicht erlernt. Ausstehende Erhöhungen (draft) bleiben sichtbar.
const visibleTalents = computed(() =>
  store.talents.filter(row => row.level > 0 || row.draft > 0)
);

const options = computed(() => {
  const needle = search.value.trim().toLowerCase();
  return catalog
    .learnableTalents(store.profession, store.advancedMode)
    .filter(
      talent => !visibleTalents.value.some(row => row.name === talent.name)
    )
    .filter(talent => talent.name.toLowerCase().includes(needle));
});

const learn = (name: string, hasTeacher: boolean) => {
  store.learnTalent(name, hasTeacher);
  dialog.value = false;
};
</script>
