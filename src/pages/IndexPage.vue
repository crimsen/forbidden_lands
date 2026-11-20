<template>
  <q-page>
    <header class="sheet-header">
      <div class="col">
        <CharacterHeaderComponent :editing="isEditing" />
      </div>
      <q-btn
        flat
        color="primary"
        :icon="isEditing ? 'mdi-check' : 'mdi-pencil'"
        :label="isEditing ? 'Fertig' : 'Bearbeiten'"
        @click="isEditing = !isEditing"
      />
    </header>

    <div class="sheet-grid">
      <section
        v-for="entry in layout"
        :key="entry.id"
        class="sheet-panel"
        :style="{ '--span': entry.span }"
      >
        <component
          :is="panelComponents[entry.id]"
          v-bind="panelProps(entry.id)"
        />
      </section>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref, type Component } from "vue";
import AppearanceComponent from "@/components/AppearanceComponent.vue";
import ArmorComponent from "@/components/ArmorComponent.vue";
import AttributesComponent from "@/components/AttributesComponent.vue";
import BackgroundComponent from "@/components/BackgroundComponent.vue";
import CharacterHeaderComponent from "@/components/CharacterHeaderComponent.vue";
import ConsumablesComponent from "@/components/ConsumablesComponent.vue";
import ItemsComponent from "@/components/ItemsComponent.vue";
import LoadSummary from "@/components/LoadSummary.vue";
import MountComponent from "@/components/MountComponent.vue";
import NotesComponent from "@/components/NotesComponent.vue";
import PictureComponent from "@/components/PictureComponent.vue";
import SkillsComponent from "@/components/SkillsComponent.vue";
import SpellbookComponent from "@/components/SpellbookComponent.vue";
import SpellsComponent from "@/components/SpellsComponent.vue";
import TalentsComponent from "@/components/TalentsComponent.vue";
import WeaponsComponent from "@/components/WeaponsComponent.vue";
import { useSettingsStore } from "@/stores/settings";

const isEditing = ref(false);
const settings = useSettingsStore();

const panelComponents: Record<string, Component> = {
  attributes: AttributesComponent,
  picture: PictureComponent,
  appearance: AppearanceComponent,
  skills: SkillsComponent,
  talents: TalentsComponent,
  load: LoadSummary,
  consumables: ConsumablesComponent,
  spellbook: SpellbookComponent,
  weapons: WeaponsComponent,
  armor: ArmorComponent,
  items: ItemsComponent,
  mounts: MountComponent,
  spells: SpellsComponent,
  background: BackgroundComponent,
  notes: NotesComponent
};

/** Panels, die den Bearbeiten-Modus kennen. */
const EDITING_PANELS = new Set([
  "attributes",
  "picture",
  "appearance",
  "skills",
  "talents",
  "mounts",
  "background"
]);

const panelProps = (id: string) =>
  EDITING_PANELS.has(id) ? { editing: isEditing.value } : {};

const layout = computed(() =>
  settings.layout.filter(entry => panelComponents[entry.id])
);
</script>
