<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Verbrauchsgüter</div>
    <div
      v-for="entry in visibleConsumables"
      :key="entry.id"
      class="row items-center no-wrap q-py-xs"
    >
      <div class="col text-body2">{{ entry.data.name }}</div>
      <div class="col-auto text-center q-mr-sm">
        <span
          v-if="entry.data.die"
          class="text-h6 text-weight-medium text-primary"
        >
          {{ entry.data.die }}
        </span>
        <span v-else class="text-grey-6">aufgebraucht</span>
        <q-tooltip class="text-body2">
          Bei jeder Verwendung würfeln: bei einer 1 oder 2 den Würfel eine Stufe
          senken. Bei 1–2 auf einem W6 ist der Vorrat aufgebraucht.
        </q-tooltip>
      </div>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-dice-multiple"
        :loading="rollingId === entry.id"
        :disable="entry.data.die === null || !bridge.connected"
        @click="rollConsumable(entry.id)"
      >
        <q-tooltip>
          {{
            bridge.connected
              ? "Verwendung würfeln: bei 1–2 eine Stufe senken"
              : "Owlbear-Extension nicht verbunden"
          }}
        </q-tooltip>
      </q-btn>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-minus"
        :disable="entry.data.die === null"
        @click="store.useConsumable(entry.id)"
      >
        <q-tooltip>Verwendung mit 1–2: eine Stufe senken</q-tooltip>
      </q-btn>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-plus"
        :disable="entry.data.die === 'W12'"
        @click="store.addConsumableUnit(entry.id)"
      >
        <q-tooltip>Einheit hinzufügen: eine Stufe erhöhen</q-tooltip>
      </q-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Notify } from "quasar";
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";
import { useBridgeStore } from "@/stores/bridge";
import { resourceRollNotation } from "@/model/consumables";
import type { RollMessage } from "@/model/bridge";

const store = useCharacterStore();
const catalog = useCatalogStore();
const bridge = useBridgeStore();

// Nahrung/Wasser immer, andere nur wenn vorhanden
const visibleConsumables = computed(() =>
  store.characterGear.consumables.filter(
    entry =>
      catalog.consumables.includes(entry.data.name) || entry.data.die !== null
  )
);

const rollingId = ref("");

/** Würfelt den Ressourcenwürfel und senkt ihn bei 1 oder 2. */
const rollConsumable = async (id: string) => {
  const entry = store.characterGear.consumables.find(row => row.id === id);
  const die = entry?.data.die ?? null;
  if (!entry || !die) return;
  rollingId.value = id;
  const message: RollMessage | null = await bridge.roll(
    resourceRollNotation(entry.data.name, die),
    entry.data.name,
    bridge.target
  );
  rollingId.value = "";
  const value = message?.result?.result?.groups[0]?.dice[0]?.value;
  if (value === undefined) {
    Notify.create({
      color: "negative",
      message: bridge.error || "Der Wurf ist fehlgeschlagen."
    });
    return;
  }
  store.useConsumableRoll(id, value);
  const after = entry.data.die;
  const outcome =
    after === null ? "aufgebraucht" : after === die ? "bleibt" : "gesenkt";
  Notify.create({
    message: `${entry.data.name} ${die} → ${value} · ${outcome}`
  });
};
</script>
