<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Inventar (Ausrüstung)</div>
      <q-btn
        dense
        flat
        icon="mdi-plus"
        label="Gegenstand hinzufügen"
        @click="openNew"
      />
    </div>

    <q-table
      :rows="rows"
      :columns="columns"
      :row-key="rowKey"
      dense
      flat
      bordered
      hide-bottom
      :pagination="{ rowsPerPage: 0 }"
    >
      <template #no-data>
        <div class="text-grey-6 q-pa-sm">Nichts dabei.</div>
      </template>
      <template #body-cell-actions="cellProps">
        <q-td :props="cellProps" class="text-right">
          <template v-if="cellProps.row.kind === 'item'">
            <q-btn
              dense
              flat
              round
              size="sm"
              icon="mdi-pencil"
              @click="editItem(cellProps.row.item)"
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
              @click="deleteItem(cellProps.row.item)"
            >
              <q-tooltip>Entfernen</q-tooltip>
            </q-btn>
          </template>
          <q-btn
            v-else-if="cellProps.row.kind === 'weapon'"
            dense
            flat
            round
            size="sm"
            icon="mdi-delete"
            color="negative"
            @click="deleteWeapon(cellProps.row.weapon)"
          >
            <q-tooltip>Waffe entfernen</q-tooltip>
          </q-btn>
          <q-btn
            v-else-if="cellProps.row.kind === 'armor'"
            dense
            flat
            round
            size="sm"
            icon="mdi-delete"
            color="negative"
            @click="deleteArmor(cellProps.row.part)"
          >
            <q-tooltip>Rüstung entfernen</q-tooltip>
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
import { computed, ref } from "vue";
import type { QTableColumn } from "quasar";
import ItemDialog from "./ItemDialog.vue";
import { blankItem, type GearItem } from "@/model/items";
import { loadOf } from "@/model/load";
import type { GearWeight, Weapon } from "@/model/weapons";
import type { ArmorPart } from "@/model/armor";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

interface InventoryRow {
  kind: "item" | "weapon" | "armor" | "consumable";
  name: string;
  type: string;
  quantity: number;
  weight: GearWeight;
  load: number;
  description: string;
  item?: GearItem;
  weapon?: Weapon;
  part?: ArmorPart;
}

const columns: QTableColumn[] = [
  { name: "name", label: "Name", field: "name", align: "left" },
  { name: "type", label: "Typ", field: "type", align: "left" },
  { name: "quantity", label: "Menge", field: "quantity", align: "left" },
  { name: "weight", label: "Gewicht", field: "weight", align: "left" },
  { name: "load", label: "Last", field: "load", align: "left" },
  {
    name: "description",
    label: "Beschreibung",
    field: "description",
    align: "left"
  },
  { name: "actions", label: "", field: "actions", align: "right" }
];

const rowKey = (row: InventoryRow) => `${row.kind}-${row.name}`;

// Alles Getragene: Ausrüstung, Waffen, Rüstung/Schilde, Verbrauchsgüter
const rows = computed<InventoryRow[]>(() => {
  const list: InventoryRow[] = [];

  for (const item of store.items) {
    list.push({
      kind: "item",
      name: item.name,
      type: "Ausrüstung",
      quantity: item.quantity,
      weight: item.weight,
      load: loadOf(item.weight, item.quantity),
      description: item.description,
      item
    });
  }

  for (const weapon of store.weapons) {
    if (weapon.name === "Unbewaffnet") continue;
    list.push({
      kind: "weapon",
      name: weapon.name,
      type: "Waffe",
      quantity: 1,
      weight: weapon.weight,
      load: loadOf(weapon.weight),
      description: weapon.notes,
      weapon
    });
  }

  for (const part of Object.keys(store.armor) as ArmorPart[]) {
    const slot = store.armor[part];
    if (!slot) continue;
    list.push({
      kind: "armor",
      name: slot.name,
      type: part === "Schild" ? "Schild" : "Rüstung",
      quantity: 1,
      weight: slot.weight,
      load: loadOf(slot.weight),
      description: slot.notes,
      part
    });
  }

  for (const consumable of store.consumables) {
    if (consumable.die === null) continue;
    list.push({
      kind: "consumable",
      name: consumable.name,
      type: "Verbrauchsgut",
      quantity: 1,
      weight: "–",
      load: 1,
      description: `Würfel ${consumable.die}`
    });
  }

  return list;
});

const dialogOpen = ref(false);
const dialogIndex = ref<number | null>(null);
const dialogItem = ref<GearItem>(blankItem());

const openNew = () => {
  dialogIndex.value = null;
  dialogItem.value = blankItem();
  dialogOpen.value = true;
};

const editItem = (item?: GearItem) => {
  if (!item) return;
  const index = store.items.indexOf(item);
  if (index < 0) return;
  dialogIndex.value = index;
  dialogItem.value = { ...item };
  dialogOpen.value = true;
};

const deleteItem = (item?: GearItem) => {
  if (!item) return;
  const index = store.items.indexOf(item);
  if (index >= 0) store.removeItem(index);
};

const deleteWeapon = (weapon?: Weapon) => {
  if (!weapon) return;
  const index = store.weapons.indexOf(weapon);
  if (index >= 0) store.removeWeapon(index);
};

const deleteArmor = (part?: ArmorPart) => {
  if (part) store.clearArmor(part);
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
