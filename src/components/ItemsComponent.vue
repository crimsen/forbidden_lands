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
      row-key="id"
      dense
      flat
      bordered
      hide-bottom
      :pagination="{ rowsPerPage: 0 }"
    >
      <template #no-data>
        <div class="text-grey-6 q-pa-sm">Nichts dabei.</div>
      </template>
      <template #body-cell-carrier="cellProps">
        <q-td :props="cellProps">
          <q-select
            :model-value="'character'"
            :options="carriers"
            emit-value
            map-options
            dense
            borderless
            @update:model-value="
              value => store.setCarrier(cellProps.row.id, value)
            "
          />
        </q-td>
      </template>
      <template #body-cell-actions="cellProps">
        <q-td :props="cellProps" class="text-right">
          <q-btn
            v-if="canEquip(cellProps.row)"
            dense
            flat
            round
            size="sm"
            :icon="cellProps.row.equipped ? 'mdi-star' : 'mdi-star-outline'"
            @click="
              store.setEquipped(cellProps.row.id, !cellProps.row.equipped)
            "
          >
            <q-tooltip>
              {{ cellProps.row.equipped ? "Ablegen" : "Ausrüsten" }}
            </q-tooltip>
          </q-btn>
          <q-btn
            v-if="cellProps.row.kind === 'item'"
            dense
            flat
            round
            size="sm"
            icon="mdi-pencil"
            @click="editItem(cellProps.row)"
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
            @click="store.removeEntry(cellProps.row.id)"
          >
            <q-tooltip>Entfernen</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <ItemDialog
      v-model="dialogOpen"
      :item="dialogItem"
      :is-new="dialogId === null"
      :carriers="carriers"
      @save="save"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { QTableColumn } from "quasar";
import ItemDialog from "./ItemDialog.vue";
import { blankItem, type GearItem } from "@/model/items";
import type { ArmorItem } from "@/model/armor";
import { listGear, type CarrierOption, type GearRow } from "@/model/gear";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

const carriers = computed<CarrierOption[]>(() => [
  { label: "Charakter", value: "character" },
  ...store.mounts.map(mount => ({
    label: mount.name || mount.animalName || "Reittier",
    value: mount.id
  }))
]);

const typeLabel = (row: GearRow) => {
  if (row.kind === "weapon") return "Waffe";
  if (row.kind === "consumable") return "Verbrauchsgut";
  if (row.kind === "item") return "Ausrüstung";
  return (row.data as ArmorItem).part === "Schild" ? "Schild" : "Rüstung";
};

const canEquip = (row: GearRow) =>
  row.kind === "weapon" || row.kind === "armor";

// Unbewaffnet ist keine Inventarzeile
const rows = computed(() =>
  listGear(store.characterGear).filter(
    row => !(row.kind === "weapon" && row.name === "Unbewaffnet")
  )
);

const columns: QTableColumn[] = [
  { name: "name", label: "Name", field: "name", align: "left" },
  {
    name: "type",
    label: "Typ",
    field: (row: GearRow) => typeLabel(row),
    align: "left"
  },
  { name: "quantity", label: "Menge", field: "quantity", align: "left" },
  { name: "weight", label: "Gewicht", field: "weight", align: "left" },
  { name: "load", label: "Last", field: "load", align: "left" },
  { name: "carrier", label: "Träger", field: "carrier", align: "left" },
  {
    name: "description",
    label: "Beschreibung",
    field: "description",
    align: "left"
  },
  { name: "actions", label: "", field: "actions", align: "right" }
];

const dialogOpen = ref(false);
const dialogId = ref<string | null>(null);
const dialogItem = ref<GearItem>(blankItem());

const openNew = () => {
  dialogId.value = null;
  dialogItem.value = blankItem();
  dialogOpen.value = true;
};

const editItem = (row: GearRow) => {
  dialogId.value = row.id;
  dialogItem.value = { ...(row.data as GearItem) };
  dialogOpen.value = true;
};

const save = (item: GearItem, carrier: string) => {
  if (dialogId.value === null) {
    store.addItemToCarrier(item, carrier);
  } else {
    store.updateItem(dialogId.value, item);
  }
  dialogOpen.value = false;
};
</script>
