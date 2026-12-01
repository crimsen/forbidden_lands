<template>
  <div>
    <div class="row items-center no-wrap q-mb-sm">
      <div class="col text-subtitle1">Rüstung &amp; Schilde</div>
      <ArmorRollButton />
    </div>

    <div class="row items-center no-wrap q-mb-md">
      <div class="col">Natürliche Rüstung</div>
      <q-input
        :model-value="store.naturalArmor"
        type="number"
        min="0"
        dense
        outlined
        style="max-width: 96px"
        @update:model-value="setNaturalArmor"
      />
    </div>

    <div v-for="part in parts" :key="part" class="q-mb-md">
      <div class="row items-center q-mb-xs">
        <div class="col text-subtitle2">{{ labelFor(part) }}</div>
        <q-btn
          dense
          flat
          icon="mdi-plus"
          :label="`${labelFor(part)} wählen`"
          @click="openNew(part)"
        />
      </div>
      <q-table
        :rows="rowsFor(part)"
        :columns="columnsFor(part)"
        row-key="name"
        dense
        flat
        bordered
        hide-bottom
        :pagination="{ rowsPerPage: 0 }"
      >
        <template #no-data>
          <div class="text-grey-6 q-pa-sm">Nichts ausgerüstet.</div>
        </template>
        <template #body-cell-actions="cellProps">
          <q-td :props="cellProps" class="text-right">
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-pencil"
              @click="openEdit(part)"
            >
              <q-tooltip>Bearbeiten</q-tooltip>
            </q-btn>
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-arrow-down"
              @click="unequip(part)"
            >
              <q-tooltip>Ablegen (bleibt im Inventar)</q-tooltip>
            </q-btn>
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-delete"
              color="negative"
              @click="store.clearArmor(part)"
            >
              <q-tooltip>Entfernen</q-tooltip>
            </q-btn>
          </q-td>
        </template>
      </q-table>
    </div>

    <ArmorDialog
      v-model="dialogOpen"
      :part="dialogPart"
      :item="dialogItem"
      :is-new="dialogIsNew"
      @save="save"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { QTableColumn } from "quasar";
import ArmorDialog from "./ArmorDialog.vue";
import ArmorRollButton from "./ArmorRollButton.vue";
import { blankArmor, type ArmorItem, type ArmorPart } from "@/model/armor";
import type { GearEntry } from "@/model/gear";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

const parts: ArmorPart[] = ["Kopf", "Körper", "Schild"];

const labelFor = (part: ArmorPart) =>
  part === "Schild" ? "Schild" : `Rüstung ${part}`;

const armorByPart = computed(() => {
  const slots: Record<ArmorPart, GearEntry<ArmorItem> | null> = {
    Kopf: null,
    Körper: null,
    Schild: null
  };
  for (const entry of store.characterGear.armor) {
    if (entry.equipped) slots[entry.data.part] = entry;
  }
  return slots;
});

const rowsFor = (part: ArmorPart) => {
  const entry = armorByPart.value[part];
  return entry ? [entry.data] : [];
};

const columnsFor = (part: ArmorPart): QTableColumn[] => [
  { name: "name", label: "Name", field: "name", align: "left" },
  {
    name: "rating",
    label: part === "Schild" ? "Bonus" : "Rüstungsschutz",
    field: "rating",
    align: "left",
    format: (value: number) => `+${value}`
  },
  { name: "weight", label: "Gewicht", field: "weight", align: "left" },
  {
    name: "properties",
    label: "Eigenschaften",
    field: "properties",
    align: "left"
  },
  { name: "notes", label: "Anmerkungen", field: "notes", align: "left" },
  { name: "actions", label: "", field: "actions", align: "right" }
];

const dialogOpen = ref(false);
const dialogPart = ref<ArmorPart>("Körper");
const dialogItem = ref<ArmorItem>(blankArmor("Körper"));
const dialogIsNew = ref(true);

const openNew = (part: ArmorPart) => {
  dialogPart.value = part;
  dialogItem.value = blankArmor(part);
  dialogIsNew.value = true;
  dialogOpen.value = true;
};

const openEdit = (part: ArmorPart) => {
  const entry = armorByPart.value[part];
  if (!entry) return;
  dialogPart.value = part;
  dialogItem.value = { ...entry.data };
  dialogIsNew.value = false;
  dialogOpen.value = true;
};

/** Ablegen: bleibt im Inventar, nur nicht mehr ausgerüstet. */
const unequip = (part: ArmorPart) => {
  const entry = armorByPart.value[part];
  if (entry) store.setEquipped(entry.id, false);
};

const save = (item: ArmorItem) => {
  store.setArmor(item);
  dialogOpen.value = false;
};

/** Natürliche Rüstung: positiver Ganzzahlwert, keine Abnutzung. */
const setNaturalArmor = (value: string | number | null) => {
  store.naturalArmor = Math.max(0, Math.floor(Number(value) || 0));
};
</script>
