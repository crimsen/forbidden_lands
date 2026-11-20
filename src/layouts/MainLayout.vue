<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="bg-primary text-white">
      <q-toolbar>
        <q-btn
          flat
          round
          dense
          icon="mdi-menu"
          aria-label="Menü"
          @click="drawer = !drawer"
        />
        <q-toolbar-title>Verbotene Lande</q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="drawer"
      side="left"
      bordered
      :width="280"
      :breakpoint="700"
    >
      <q-list>
        <q-item-label header>Charaktere</q-item-label>

        <q-item
          v-for="entry in characters.items"
          :key="entry.id"
          clickable
          :active="entry.id === characters.currentId"
          @click="open(entry.id)"
        >
          <q-item-section avatar>
            <q-icon name="mdi-account-outline" />
          </q-item-section>
          <q-item-section>{{ characters.displayName(entry) }}</q-item-section>
          <q-item-section side>
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-delete"
              color="negative"
              @click.stop="askRemove(entry)"
            >
              <q-tooltip>Charakter löschen</q-tooltip>
            </q-btn>
          </q-item-section>
        </q-item>

        <q-item clickable @click="create">
          <q-item-section avatar>
            <q-icon name="mdi-plus" />
          </q-item-section>
          <q-item-section>Neuer Charakter</q-item-section>
        </q-item>

        <q-separator class="q-my-sm" />

        <q-item to="/einstellungen" clickable @click="drawer = false">
          <q-item-section avatar>
            <q-icon name="mdi-cog-outline" />
          </q-item-section>
          <q-item-section>
            <q-item-label>Einstellungen</q-item-label>
            <q-item-label caption
              >Layout · Synchronisation folgt später</q-item-label
            >
          </q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-dialog v-model="confirming">
      <q-card style="min-width: 280px">
        <q-card-section class="text-subtitle1">
          Charakter löschen?
        </q-card-section>
        <q-card-section class="q-pt-none text-body2">
          „{{ pending ? characters.displayName(pending) : "" }}“ verschwindet
          aus der Liste.
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Abbrechen" v-close-popup />
          <q-btn color="negative" label="Löschen" @click="removeConfirmed" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-page-container>
      <NewCharacterWizard v-if="showWizard" />
      <router-view v-else />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import type { CharacterSummary } from "@/model/character";
import NewCharacterWizard from "@/components/NewCharacterWizard.vue";
import { useCharactersStore } from "@/stores/characters";

const route = useRoute();
const router = useRouter();
const characters = useCharactersStore();

const drawer = ref(false);
const confirming = ref(false);
const pending = ref<CharacterSummary | null>(null);

/** Ohne Charakter zeigt die App den Wizard — außer auf der Einstellungsseite. */
const showWizard = computed(
  () =>
    characters.creating ||
    (!characters.currentId && route.path !== "/einstellungen")
);

const open = (characterId: string) => {
  drawer.value = false;
  void characters.open(characterId);
  // Immer zum Bogen — sonst bliebe man auf der Einstellungsseite.
  void router.push("/");
};

const create = () => {
  drawer.value = false;
  characters.startCreate();
  void router.push("/");
};

const askRemove = (entry: CharacterSummary) => {
  pending.value = entry;
  confirming.value = true;
};

const removeConfirmed = () => {
  confirming.value = false;
  if (pending.value) void characters.remove(pending.value.id);
};
</script>
