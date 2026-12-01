<template>
  <q-page>
    <div class="row items-center">
      <div class="col">
        <div class="text-h6">Einstellungen</div>
        <div class="text-caption text-grey-6">
          Panels per Ziehen verschieben (oder mit den Pfeilen) und ihre Breite
          im Raster einstellen.
        </div>
      </div>
      <q-btn
        flat
        color="primary"
        icon="mdi-upload"
        label="Layout exportieren"
        @click="exportLayout"
      />
      <q-btn
        flat
        color="primary"
        icon="mdi-download"
        label="Layout importieren"
        @click="importLayout"
      />
      <q-btn
        flat
        color="primary"
        icon="mdi-restore"
        label="Auf Standard zurücksetzen"
        @click="resetLayout"
      />
    </div>

    <q-card class="q-mt-md">
      <div class="row items-center q-py-sm q-px-md">
        <div class="col">
          <div class="text-subtitle1">Owlbear-Bridge</div>
          <div class="text-caption text-grey-6">
            {{
              bridge.connected
                ? "Extension verbunden"
                : "Keine Extension verbunden (Port 47823)"
            }}
          </div>
          <div class="row items-center q-gutter-sm q-mt-xs">
            <code class="text-body2">{{ bridge.pairingCode || "…" }}</code>
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-content-copy"
              :disable="!bridge.pairingCode"
              @click="copyToken"
            >
              <q-tooltip>Kopplungscode kopieren</q-tooltip>
            </q-btn>
            <q-btn
              dense
              flat
              icon="mdi-refresh"
              label="Neu generieren"
              @click="confirmingToken = true"
            />
          </div>
        </div>
        <q-btn
          color="primary"
          icon="mdi-dice-multiple"
          label="Testwurf senden"
          :disable="!bridge.connected"
          @click="testRoll"
        />
      </div>
      <RelaySettings />
      <div
        v-if="bridge.error"
        class="q-px-md q-pb-sm text-caption text-negative"
      >
        {{ bridge.error }}
      </div>
      <pre
        v-if="bridge.last"
        class="q-ma-md q-pa-sm bg-grey-2 text-caption"
        style="max-height: 200px; overflow: auto"
        >{{ JSON.stringify(bridge.last, null, 2) }}</pre>
    </q-card>

    <q-card class="q-mt-md">
      <div class="row items-center q-py-sm q-px-md">
        <div class="col">
          <div class="text-subtitle1">Cloud-Sync</div>
          <div class="text-caption text-grey-6">
            {{
              syncConfigured
                ? `Server: ${syncConfiguredUrl}`
                : "Nicht eingerichtet"
            }}
          </div>
        </div>
        <q-btn
          flat
          color="primary"
          icon="mdi-file-compare"
          label="Vergleichen"
          :disable="!syncConfigured || !characters.currentId || syncBusy"
          @click="runCompare"
        />
        <q-btn
          color="primary"
          icon="mdi-cloud-sync"
          label="Jetzt synchronisieren"
          :disable="!syncConfigured || syncBusy"
          :loading="syncBusy"
          @click="runSync"
        />
      </div>

      <div class="row q-col-gutter-sm q-px-md">
        <q-input
          v-model="syncUrl"
          class="col-12 col-sm-6"
          dense
          outlined
          label="Serveradresse"
          placeholder="https://server.example"
        />
        <q-input
          v-model="syncSecret"
          class="col-12 col-sm-6"
          dense
          outlined
          type="password"
          label="Secret"
        />
      </div>
      <div class="q-px-md q-pt-sm">
        <q-select
          dense
          outlined
          emit-value
          map-options
          :options="intervalOptions"
          :model-value="syncInterval"
          label="Automatischer Abgleich"
          style="max-width: 280px"
          :disable="!syncConfigured"
          @update:model-value="value => setIntervalMinutes(Number(value))"
        />
      </div>
      <div class="q-px-md q-py-sm">
        <q-btn
          flat
          color="primary"
          icon="mdi-content-save"
          label="Speichern"
          @click="saveSync"
        />
      </div>

      <div v-if="syncError" class="q-px-md q-pb-sm text-caption text-negative">
        {{ syncError }}
      </div>
      <div
        v-if="syncPulled || syncPushed"
        class="q-px-md q-pb-sm text-caption text-grey-7"
      >
        {{ syncPulled }} geladen, {{ syncPushed }}
        hochgeladen
      </div>

      <div v-if="syncConflicts.length" class="q-px-md q-pb-md">
        <div class="text-subtitle2 q-mb-sm">Konflikte</div>
        <div
          v-for="conflict in syncConflicts"
          :key="conflict.characterId"
          class="row items-center q-gutter-sm q-mb-xs"
        >
          <div class="col">{{ conflict.name || conflict.characterId }}</div>
          <q-btn
            dense
            outline
            color="grey-8"
            label="Vergleichen"
            @click="openCompare(conflict)"
          />
          <q-btn
            dense
            outline
            color="primary"
            label="Lokal behalten"
            @click="resolveConflict(conflict.characterId, 'local')"
          />
          <q-btn
            dense
            outline
            color="primary"
            label="Cloud übernehmen"
            @click="resolveConflict(conflict.characterId, 'remote')"
          />
        </div>
      </div>
    </q-card>

    <q-dialog
      :model-value="compareConflict !== null"
      @hide="compareConflict = null"
    >
      <q-card style="min-width: 680px; max-width: 90vw">
        <q-card-section class="row items-center q-py-sm">
          <div class="col">
            <div class="text-subtitle1">
              Vergleich:
              {{ compareConflict?.name || compareConflict?.characterId }}
            </div>
            <div class="text-caption text-grey-7">
              {{ changedCount }} Unterschiede · links lokal, rechts Cloud
            </div>
          </div>
          <q-btn
            flat
            round
            dense
            icon="mdi-close"
            @click="compareConflict = null"
          />
        </q-card-section>
        <q-separator />
        <q-card-section class="row items-center q-py-sm">
          <q-btn-toggle
            v-model="showAll"
            dense
            flat
            no-caps
            toggle-color="primary"
            :options="[
              { label: 'Nur Unterschiede', value: false },
              { label: 'Alle Felder', value: true }
            ]"
          />
        </q-card-section>
        <q-separator />
        <q-card-section
          style="max-height: 60vh; overflow: auto"
          class="q-pa-none"
        >
          <div v-if="!compareRows.length" class="q-pa-md text-grey-7">
            Keine inhaltlichen Unterschiede im Zustand.
          </div>
          <q-markup-table v-else dense flat class="text-left">
            <thead>
              <tr>
                <th style="width: 40%">Feld</th>
                <th style="width: 30%">Lokal</th>
                <th style="width: 30%">Cloud</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in compareRows"
                :key="row.path"
                :class="row.changed ? 'bg-orange-1' : ''"
              >
                <td>
                  <div class="text-body2">{{ row.label }}</div>
                  <div class="text-caption text-grey-6">{{ row.path }}</div>
                </td>
                <td :class="row.changed ? 'text-weight-medium' : 'text-grey-5'">
                  {{ row.local }}
                </td>
                <td :class="row.changed ? 'text-weight-medium' : 'text-grey-5'">
                  {{ row.remote }}
                </td>
              </tr>
            </tbody>
          </q-markup-table>
        </q-card-section>
        <q-separator />
        <q-card-actions align="right">
          <q-btn
            flat
            color="primary"
            label="Lokal behalten"
            :disable="syncBusy"
            @click="decideCompare('local')"
          />
          <q-btn
            flat
            color="primary"
            label="Cloud übernehmen"
            :disable="syncBusy"
            @click="decideCompare('remote')"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-card class="q-mt-md">
      <div v-for="(entry, index) in layout" :key="entry.id">
        <q-separator v-if="index > 0" />
        <div
          class="row items-center q-py-sm q-px-md"
          :class="dragIndex === index ? 'bg-grey-3' : ''"
          draggable="true"
          style="-webkit-user-drag: element"
          @dragstart="dragIndex = index"
          @dragover.prevent
          @drop="onDrop(index)"
          @dragend="dragIndex = null"
        >
          <q-icon
            name="mdi-drag-vertical"
            size="sm"
            class="q-mr-sm"
            style="cursor: move"
          />
          <div class="col">
            <div>{{ titleOf(entry.id) }}</div>
            <div class="text-caption text-grey-6">
              Breite {{ entry.span }} / 12
            </div>
          </div>
          <div class="col-auto q-mr-sm" style="min-width: 200px">
            <q-slider
              :model-value="entry.span"
              :min="MIN_SPAN"
              :max="MAX_SPAN"
              :step="1"
              label
              label-always
              @update:model-value="value => setSpan(entry.id, Number(value))"
            />
          </div>
          <div class="col-auto row no-wrap">
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-arrow-up"
              aria-label="Nach oben"
              :disable="index === 0"
              @click="moveBy(index, -1)"
            />
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-arrow-down"
              aria-label="Nach unten"
              :disable="index === layout.length - 1"
              @click="moveBy(index, 1)"
            />
          </div>
        </div>
      </div>
    </q-card>

    <q-dialog v-model="confirmingToken">
      <q-card style="min-width: 320px">
        <q-card-section class="text-subtitle1">
          Neuen Kopplungscode erzeugen?
        </q-card-section>
        <q-card-section class="q-pt-none text-body2">
          Die Verbindung zur Extension wird getrennt. Dort muss danach der neue
          Code eingetragen werden.
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Abbrechen" v-close-popup />
          <q-btn
            color="primary"
            label="Neu generieren"
            @click="regenerateToken"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { Notify } from "quasar";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { findPanel, MAX_SPAN, MIN_SPAN } from "@/model/layout";
import {
  fileNameFor,
  parseLayoutFile,
  serializeLayoutFile
} from "@/model/backup";
import type { SyncConflict, SyncDecision } from "@/model/sync";
import { diffStates } from "@/model/syncDiff";
import { openTextFile, saveTextFile } from "@/infrastructure/files";
import { useSettingsStore } from "@/stores/settings";
import { useBridgeStore } from "@/stores/bridge";
import { useSyncStore } from "@/stores/sync";
import { useCharactersStore } from "@/stores/characters";
import RelaySettings from "@/components/RelaySettings.vue";

const settings = useSettingsStore();
const bridge = useBridgeStore();
const syncStore = useSyncStore();
const characters = useCharactersStore();
const {
  configured: syncConfigured,
  url: syncConfiguredUrl,
  busy: syncBusy,
  error: syncError,
  conflicts: syncConflicts,
  lastPulled: syncPulled,
  lastPushed: syncPushed,
  intervalMinutes: syncInterval
} = storeToRefs(syncStore);

/** Auswahl des laufenden Abgleichs (0 = aus). */
const intervalOptions = [
  { label: "Aus", value: 0 },
  { label: "Jede Minute", value: 1 },
  { label: "Alle 5 Minuten", value: 5 },
  { label: "Alle 15 Minuten", value: 15 },
  { label: "Alle 30 Minuten", value: 30 },
  { label: "Stündlich", value: 60 }
];
const setIntervalMinutes = (minutes: number) =>
  void syncStore.setAutoSyncMinutes(minutes);

const dragIndex = ref<number | null>(null);
const confirmingToken = ref(false);
const syncUrl = ref("");
const syncSecret = ref("");
/** Konflikt, dessen beide Stände gerade verglichen werden (null = zu). */
const compareConflict = ref<SyncConflict | null>(null);
/** Vergleichsansicht: nur Unterschiede oder alle Felder. */
const showAll = ref(false);
const compareAll = computed(() =>
  compareConflict.value
    ? diffStates(
        compareConflict.value.local,
        compareConflict.value.remote,
        true
      )
    : []
);
const changedCount = computed(
  () => compareAll.value.filter(row => row.changed).length
);
const compareRows = computed(() =>
  showAll.value ? compareAll.value : compareAll.value.filter(row => row.changed)
);

const openCompare = (conflict: SyncConflict) => {
  showAll.value = false;
  compareConflict.value = conflict;
};

// Über das Konflikt-Banner hierher gesprungen: ersten Konflikt direkt zeigen.
onMounted(() => {
  const first = syncConflicts.value[0];
  if (first) openCompare(first);
});

watch(syncConfiguredUrl, value => (syncUrl.value = value), { immediate: true });

const saveSync = async () => {
  try {
    await syncStore.configure(syncUrl.value, syncSecret.value);
    syncSecret.value = "";
    Notify.create({ message: "Cloud-Sync gespeichert", color: "positive" });
  } catch (error) {
    Notify.create({
      message: `Speichern fehlgeschlagen: ${String(error)}`,
      color: "negative"
    });
  }
};

const runSync = () => void syncStore.now();

/** Vergleicht den offenen Charakter mit dem Cloud-Stand. */
const runCompare = async () => {
  const characterId = characters.currentId;
  if (!characterId) return;
  const result = await syncStore.compare(characterId);
  if (result) openCompare(result);
};

const resolveConflict = (characterId: string, decision: SyncDecision) =>
  void syncStore.resolve(characterId, decision);

const decideCompare = (decision: SyncDecision) => {
  const conflict = compareConflict.value;
  compareConflict.value = null;
  if (conflict) void syncStore.resolve(conflict.characterId, decision);
};

const testRoll = () => void bridge.roll("3d6", "Testwurf");

const copyToken = async () => {
  try {
    await writeText(bridge.pairingCode);
    Notify.create({ message: "Kopplungscode kopiert", color: "positive" });
  } catch (error) {
    Notify.create({
      message: `Kopieren fehlgeschlagen: ${String(error)}`,
      color: "negative"
    });
  }
};

const regenerateToken = async () => {
  confirmingToken.value = false;
  try {
    await bridge.regenerate();
    Notify.create({
      message: "Neuer Kopplungscode erzeugt",
      color: "positive"
    });
  } catch (error) {
    Notify.create({
      message: `Neu generieren fehlgeschlagen: ${String(error)}`,
      color: "negative"
    });
  }
};

const layout = computed(() => settings.layout);

const titleOf = (id: string) => findPanel(id)?.title ?? id;

const moveTo = (from: number, to: number) => {
  if (from === to) return;
  const next = [...settings.layout];
  const [moved] = next.splice(from, 1);
  if (!moved) return;
  next.splice(to, 0, moved);
  void settings.setLayout(next);
};

const onDrop = (index: number) => {
  const from = dragIndex.value;
  dragIndex.value = null;
  if (from !== null) moveTo(from, index);
};

const moveBy = (index: number, delta: number) => {
  const target = index + delta;
  if (target < 0 || target >= settings.layout.length) return;
  moveTo(index, target);
};

const setSpan = (id: string, span: number) => {
  void settings.setLayout(
    settings.layout.map(entry => (entry.id === id ? { ...entry, span } : entry))
  );
};

const resetLayout = () => {
  void settings.resetLayout();
};

const exportLayout = async () => {
  try {
    const path = await saveTextFile(
      fileNameFor("layout", "layout"),
      serializeLayoutFile(settings.layout)
    );
    if (path)
      Notify.create({ message: "Layout exportiert", color: "positive" });
  } catch (error) {
    Notify.create({
      message: `Export fehlgeschlagen: ${String(error)}`,
      color: "negative"
    });
  }
};

const importLayout = async () => {
  try {
    const raw = await openTextFile();
    if (raw === null) return;
    await settings.setLayout(parseLayoutFile(raw));
    Notify.create({ message: "Layout importiert", color: "positive" });
  } catch (error) {
    Notify.create({
      message: `Import fehlgeschlagen: ${String(error)}`,
      color: "negative"
    });
  }
};
</script>
