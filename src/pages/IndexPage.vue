<template>
  <q-page>
    <div class="row items-center q-mb-sm">
      <div class="col">
        <CharacterHeaderComponent :editing="isEditing" />
      </div>
      <div class="col-auto">
        <q-btn
          flat
          :icon="isEditing ? 'mdi-check' : 'mdi-pencil'"
          :label="isEditing ? 'Fertig' : 'Bearbeiten'"
          @click="isEditing = !isEditing"
        />
      </div>
    </div>
    <div class="row">
      <div class="col">
        <AttributesComponent :editing="isEditing" />
      </div>
      <div class="col">
        <PictureComponent :editing="isEditing" />
      </div>
      <div class="col">
        <AppearanceComponent :editing="isEditing" />
      </div>
    </div>
    <div class="row">
      <div class="col">
        <SkillsComponent :editing="isEditing" />
      </div>
      <div class="col">
        <TalentsComponent :editing="isEditing" />
      </div>
    </div>
    <div class="row">
      <div class="col">
        <WeaponsComponent />
      </div>
    </div>
    <div class="row">
      <div class="col">
        <ArmorComponent />
      </div>
    </div>
    <div class="row">
      <div class="col">
        <LoadSummary />
        <ItemsComponent />
      </div>
    </div>
    <div class="row">
      <div class="col">Verbrauchsgüter</div>
      <div class="col">Reittier</div>
    </div>
    <div class="row">
      <div class="col">Notizen</div>
      <div class="col">Zauber</div>
      <div class="col">Zauberbuch</div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from "vue";
import AppearanceComponent from "@/components/AppearanceComponent.vue";
import ArmorComponent from "@/components/ArmorComponent.vue";
import AttributesComponent from "@/components/AttributesComponent.vue";
import CharacterHeaderComponent from "@/components/CharacterHeaderComponent.vue";
import ItemsComponent from "@/components/ItemsComponent.vue";
import LoadSummary from "@/components/LoadSummary.vue";
import PictureComponent from "@/components/PictureComponent.vue";
import SkillsComponent from "@/components/SkillsComponent.vue";
import TalentsComponent from "@/components/TalentsComponent.vue";
import WeaponsComponent from "@/components/WeaponsComponent.vue";

const isEditing = ref(false);
</script>
