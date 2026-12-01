<template>
  <q-page>
    <header class="sheet-header">
      <div class="col">
        <CharacterHeaderComponent :editing="isEditing" />
      </div>
      <div class="column items-center q-gutter-y-xs">
        <q-btn
          flat
          color="primary"
          :icon="isEditing ? 'mdi-check' : 'mdi-pencil'"
          :aria-label="isEditing ? 'Fertig' : 'Bearbeiten'"
          @click="isEditing = !isEditing"
        />
        <RollButton />
      </div>
    </header>

    <q-banner
      v-if="syncConflicts.length"
      dense
      class="bg-orange-2 text-orange-10"
    >
      <template #avatar>
        <q-icon name="mdi-cloud-alert" />
      </template>
      Cloud-Konflikt: {{ conflictNames }} — bitte entscheiden.
      <template #action>
        <q-btn flat no-caps label="Vergleichen" @click="openConflicts" />
      </template>
    </q-banner>

    <div class="sheet-grid">
      <section
        v-for="entry in layout"
        :key="entry.id"
        class="sheet-panel"
        :class="{ 'sheet-panel--collapsed': isCollapsed(entry.id) }"
        :style="{ '--span': entry.span }"
      >
        <q-btn
          class="panel-eye"
          dense
          flat
          round
          size="sm"
          :icon="isCollapsed(entry.id) ? 'mdi-eye-off' : 'mdi-eye'"
          :aria-label="
            isCollapsed(entry.id) ? 'Panel ausklappen' : 'Panel einklappen'
          "
          @click="character.togglePanel(entry.id)"
        >
          <q-tooltip>
            {{ isCollapsed(entry.id) ? "Ausklappen" : "Einklappen" }}
          </q-tooltip>
        </q-btn>
        <div class="panel-body">
          <component
            :is="panelComponents[entry.id]"
            v-bind="panelProps(entry.id)"
          />
        </div>
      </section>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref, type Component } from "vue";
import { useRouter } from "vue-router";
import AppearanceComponent from "@/components/AppearanceComponent.vue";
import ArmorComponent from "@/components/ArmorComponent.vue";
import AttributesComponent from "@/components/AttributesComponent.vue";
import BackgroundComponent from "@/components/BackgroundComponent.vue";
import CharacterHeaderComponent from "@/components/CharacterHeaderComponent.vue";
import ConsumablesComponent from "@/components/ConsumablesComponent.vue";
import CriticalInjuryComponent from "@/components/CriticalInjuryComponent.vue";
import ItemsComponent from "@/components/ItemsComponent.vue";
import LoadSummary from "@/components/LoadSummary.vue";
import MountComponent from "@/components/MountComponent.vue";
import NotesComponent from "@/components/NotesComponent.vue";
import PictureComponent from "@/components/PictureComponent.vue";
import RollButton from "@/components/RollButton.vue";
import SkillsComponent from "@/components/SkillsComponent.vue";
import SpellsComponent from "@/components/SpellsComponent.vue";
import StatesComponent from "@/components/StatesComponent.vue";
import TalentsComponent from "@/components/TalentsComponent.vue";
import WeaponsComponent from "@/components/WeaponsComponent.vue";
import { useSettingsStore } from "@/stores/settings";
import { useCharacterStore } from "@/stores/character";
import { useSyncStore } from "@/stores/sync";

const isEditing = ref(false);
const settings = useSettingsStore();
const character = useCharacterStore();
const sync = useSyncStore();
const router = useRouter();

const syncConflicts = computed(() => sync.conflicts);
const conflictNames = computed(() =>
  sync.conflicts.map(entry => entry.name || entry.characterId).join(", ")
);
const openConflicts = () => void router.push("/einstellungen");

const isCollapsed = (panelId: string) =>
  character.collapsedPanels.includes(panelId);

const panelComponents: Record<string, Component> = {
  attributes: AttributesComponent,
  picture: PictureComponent,
  appearance: AppearanceComponent,
  states: StatesComponent,
  criticalInjury: CriticalInjuryComponent,
  skills: SkillsComponent,
  talents: TalentsComponent,
  load: LoadSummary,
  consumables: ConsumablesComponent,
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
