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

    <div class="sheet-top">
      <section class="sheet-panel">
        <div class="text-subtitle1">Attribute</div>
        <AttributesComponent :editing="isEditing" />
      </section>

      <section class="sheet-panel">
        <div class="text-subtitle1">Bild</div>
        <PictureComponent :editing="isEditing" />
      </section>

      <section class="sheet-panel">
        <AppearanceComponent :editing="isEditing" />
      </section>
    </div>

    <div class="sheet-grid">
      <section class="sheet-panel">
        <SkillsComponent :editing="isEditing" />
      </section>

      <section class="sheet-panel">
        <TalentsComponent :editing="isEditing" />
      </section>

      <section class="sheet-panel">
        <LoadSummary />
      </section>

      <section class="sheet-panel">
        <ConsumablesComponent />
      </section>

      <section class="sheet-panel">
        <SpellbookComponent />
      </section>

      <section class="sheet-panel sheet-panel--wide">
        <WeaponsComponent />
      </section>

      <section class="sheet-panel sheet-panel--wide">
        <ArmorComponent />
      </section>

      <section class="sheet-panel sheet-panel--wide">
        <ItemsComponent />
      </section>

      <section class="sheet-panel sheet-panel--wide">
        <MountComponent :editing="isEditing" />
      </section>

      <section class="sheet-panel sheet-panel--wide">
        <SpellsComponent />
      </section>

      <section class="sheet-panel sheet-panel--wide">
        <BackgroundComponent :editing="isEditing" />
      </section>

      <section class="sheet-panel sheet-panel--wide">
        <NotesComponent />
      </section>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from "vue";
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

const isEditing = ref(false);
</script>
