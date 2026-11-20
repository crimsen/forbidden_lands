<template>
  <q-page>
    <div class="row items-center">
      <div class="col">
        <div class="text-h6">Einstellungen</div>
        <div class="text-caption text-grey-6">
          Panels per Ziehen verschieben und ihre Breite im Raster einstellen.
        </div>
      </div>
      <q-btn
        flat
        color="primary"
        icon="mdi-restore"
        label="Auf Standard zurücksetzen"
        @click="resetLayout"
      />
    </div>

    <q-card class="q-mt-md">
      <q-list separator>
        <q-item
          v-for="(entry, index) in layout"
          :key="entry.id"
          draggable="true"
          :class="dragIndex === index ? 'bg-grey-3' : ''"
          @dragstart="dragIndex = index"
          @dragover.prevent
          @drop="onDrop(index)"
          @dragend="dragIndex = null"
        >
          <q-item-section avatar>
            <q-icon name="mdi-drag-vertical" style="cursor: move" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ titleOf(entry.id) }}</q-item-label>
            <q-item-label caption>Breite {{ entry.span }} / 12</q-item-label>
          </q-item-section>
          <q-item-section side style="min-width: 220px">
            <q-slider
              :model-value="entry.span"
              :min="MIN_SPAN"
              :max="MAX_SPAN"
              :step="1"
              label
              label-always
              @update:model-value="value => setSpan(entry.id, Number(value))"
            />
          </q-item-section>
        </q-item>
      </q-list>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { findPanel, MAX_SPAN, MIN_SPAN } from "@/model/layout";
import { useSettingsStore } from "@/stores/settings";

const settings = useSettingsStore();
const dragIndex = ref<number | null>(null);

const layout = computed(() => settings.layout);

const titleOf = (id: string) => findPanel(id)?.title ?? id;

const onDrop = (index: number) => {
  const from = dragIndex.value;
  dragIndex.value = null;
  if (from === null || from === index) return;

  const next = [...settings.layout];
  const [moved] = next.splice(from, 1);
  if (!moved) return;
  next.splice(index, 0, moved);
  void settings.setLayout(next);
};

const setSpan = (id: string, span: number) => {
  void settings.setLayout(
    settings.layout.map(entry => (entry.id === id ? { ...entry, span } : entry))
  );
};

const resetLayout = () => {
  void settings.resetLayout();
};
</script>
