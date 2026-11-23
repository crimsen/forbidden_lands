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
          <div class="text-caption text-grey-6">
            Kopplungscode für die Extension:
            <code>{{ bridge.pairingCode || "…" }}</code>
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
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Notify } from "quasar";
import { findPanel, MAX_SPAN, MIN_SPAN } from "@/model/layout";
import {
  fileNameFor,
  parseLayoutFile,
  serializeLayoutFile
} from "@/model/backup";
import { openTextFile, saveTextFile } from "@/infrastructure/files";
import { useSettingsStore } from "@/stores/settings";
import { useBridgeStore } from "@/stores/bridge";

const settings = useSettingsStore();
const bridge = useBridgeStore();
const dragIndex = ref<number | null>(null);

const testRoll = () => void bridge.roll("3d6", "Testwurf");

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
