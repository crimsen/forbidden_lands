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
        <EventRollButton />
        <q-chip
          dense
          square
          :icon="bridge.connected ? 'mdi-lan-connect' : 'mdi-lan-disconnect'"
          :color="bridge.connected ? 'positive' : 'grey-8'"
          text-color="white"
          :label="
            bridge.connected ? 'Extension verbunden' : 'Extension getrennt'
          "
        >
          <q-tooltip>Owlbear-Bridge (Port 47823)</q-tooltip>
        </q-chip>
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

        <q-item
          clickable
          :disable="!characters.currentId"
          @click="exportCharacter"
        >
          <q-item-section avatar>
            <q-icon name="mdi-upload" />
          </q-item-section>
          <q-item-section>Charakter exportieren</q-item-section>
        </q-item>

        <q-item clickable @click="importCharacter">
          <q-item-section avatar>
            <q-icon name="mdi-download" />
          </q-item-section>
          <q-item-section>Charakter importieren</q-item-section>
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

    <q-dialog v-model="importing">
      <q-card style="min-width: 320px">
        <q-card-section class="text-subtitle1">
          Charakter importieren
        </q-card-section>
        <q-card-section class="q-pt-none text-body2">
          „{{ pendingImport ? pendingImport.name || "Unbenannt" : "" }}“ als
          neuen Charakter ergänzen oder einen vorhandenen mit gleicher Herkunft
          ersetzen?
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Abbrechen" v-close-popup />
          <q-btn flat label="Ersetzen" @click="applyImport('replace')" />
          <q-btn color="primary" label="Ergänzen" @click="applyImport('add')" />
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
import { Notify } from "quasar";
import { useRoute, useRouter } from "vue-router";
import type { CharacterSummary } from "@/model/character";
import {
  fileNameFor,
  parseCharacterFile,
  serializeCharacterFile,
  type CharacterFile
} from "@/model/backup";
import { openTextFile, saveTextFile } from "@/infrastructure/files";
import NewCharacterWizard from "@/components/NewCharacterWizard.vue";
import EventRollButton from "@/components/EventRollButton.vue";
import { useBridgeStore } from "@/stores/bridge";
import { useCharactersStore } from "@/stores/characters";

const route = useRoute();
const router = useRouter();
const characters = useCharactersStore();
const bridge = useBridgeStore();

const drawer = ref(false);
const confirming = ref(false);
const pending = ref<CharacterSummary | null>(null);
const importing = ref(false);
const pendingImport = ref<CharacterFile | null>(null);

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

const exportCharacter = async () => {
  const file = characters.exportCurrent();
  if (!file) return;
  try {
    const path = await saveTextFile(
      fileNameFor(file.name, "charakter"),
      serializeCharacterFile(file)
    );
    if (path) {
      Notify.create({ message: "Charakter exportiert", color: "positive" });
    }
  } catch (error) {
    Notify.create({
      message: `Export fehlgeschlagen: ${String(error)}`,
      color: "negative"
    });
  }
};

const importCharacter = async () => {
  try {
    const raw = await openTextFile();
    if (raw === null) return;
    pendingImport.value = parseCharacterFile(raw);
    importing.value = true;
  } catch (error) {
    Notify.create({
      message: `Import fehlgeschlagen: ${String(error)}`,
      color: "negative"
    });
  }
};

const applyImport = async (mode: "add" | "replace") => {
  const file = pendingImport.value;
  importing.value = false;
  if (!file) return;
  drawer.value = false;
  await characters.importCharacter(file, mode);
  void router.push("/");
  Notify.create({ message: "Charakter importiert", color: "positive" });
};
</script>
