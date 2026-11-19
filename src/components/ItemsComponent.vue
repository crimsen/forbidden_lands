<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Ausrüstung</div>
      <q-btn
        dense
        flat
        icon="mdi-plus"
        label="Gegenstand hinzufügen"
        @click="openNew"
      />
    </div>

    <q-table
      :rows="store.items"
      :columns="columns"
      row-key="name"
      dense
      flat
      bordered
      hide-bottom
      :pagination="{ rowsPerPage: 0 }"
    >
      <template #no-data>
        <div class="text-grey-6 q-pa-sm">Keine Ausrüstung.</div>
      </template>
      <template #body-cell-actions="cellProps">
        <q-td :props="cellProps" class="text-right">
          <q-btn
            dense
            flat
            round
            size="sm"
            icon="mdi-pencil"
            @click="openEdit(cellProps.row)"
          >
            <q-tooltip>Bearbeiten</q-tooltip>
          </q-btn>
          <q-btn
            dense
            flat
            round
            size="sm"
            icon="mdi-delete"
            color="negative"
            @click="remove(cellProps.row)"
          >
            <q-tooltip>Entfernen</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <ItemDialog
      v-model="dialogOpen"
      :item="dialogItem"
      :is-new="dialogIndex === null"
      @save="save"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { QTableColumn } from "quasar";
import ItemDialog from "./ItemDialog.vue";
import { blankItem, type GearItem } from "@/model/items";
import { loadOf } from "@/model/load";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

const columns: QTableColumn[] = [
  { name: "name", label: "Name", field: "name", align: "left" },
  { name: "quantity", label: "Menge", field: "quantity", align: "left" },
  { name: "weight", label: "Gewicht", field: "weight", align: "left" },
  {
    name: "load",
    label: "Last",
    field: (row: GearItem) => loadOf(row.weight, row.quantity),
    align: "left"
  },
  {
    name: "description",
    label: "Beschreibung",
    field: "description",
    align: "left"
  },
  { name: "actions", label: "", field: "actions", align: "right" }
];

const dialogOpen = ref(false);
const dialogIndex = ref<number | null>(null);
const dialogItem = ref<GearItem>(blankItem());

const openNew = () => {
  dialogIndex.value = null;
  dialogItem.value = blankItem();
  dialogOpen.value = true;
};

const openEdit = (item: GearItem) => {
  const index = store.items.indexOf(item);
  if (index < 0) return;
  dialogIndex.value = index;
  dialogItem.value = { ...item };
  dialogOpen.value = true;
};

const remove = (item: GearItem) => {
  const index = store.items.indexOf(item);
  if (index >= 0) store.removeItem(index);
};

const save = (item: GearItem) => {
  if (dialogIndex.value === null) {
    store.addItem(item);
  } else {
    store.updateItem(dialogIndex.value, item);
  }
  dialogOpen.value = false;
};
</script>
