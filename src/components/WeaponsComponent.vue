<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Waffen</div>
      <q-btn
        dense
        flat
        icon="mdi-plus"
        label="Waffe hinzufügen"
        @click="openNew"
      />
    </div>

    <q-table
      :rows="weapons"
      :columns="columns"
      row-key="id"
      dense
      flat
      bordered
      hide-bottom
      :pagination="{ rowsPerPage: 0 }"
    >
      <template #no-data>
        <div class="text-grey-6 q-pa-sm">Keine Waffen.</div>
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
            v-if="cellProps.row.data.name !== 'Unbewaffnet'"
            dense
            flat
            round
            size="sm"
            icon="mdi-delete"
            color="negative"
            @click="store.removeWeapon(cellProps.row.id)"
          >
            <q-tooltip>Waffe entfernen</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <WeaponDialog
      v-model="dialogOpen"
      :weapon="dialogDraft"
      :is-new="dialogId === null"
      @save="save"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { QTableColumn } from "quasar";
import WeaponDialog from "./WeaponDialog.vue";
import { blankWeapon, type Weapon } from "@/model/weapons";
import type { GearEntry } from "@/model/gear";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

const weapons = computed(() =>
  store.characterGear.weapons.filter(entry => entry.equipped)
);

const columns: QTableColumn[] = [
  {
    name: "name",
    label: "Name",
    field: (row: GearEntry<Weapon>) => row.data.name,
    align: "left"
  },
  {
    name: "bonus",
    label: "Bonus",
    field: (row: GearEntry<Weapon>) => row.data.bonus,
    align: "left"
  },
  {
    name: "damage",
    label: "Schaden",
    field: (row: GearEntry<Weapon>) => row.data.damage,
    align: "left"
  },
  {
    name: "range",
    label: "Reichweite",
    field: (row: GearEntry<Weapon>) => row.data.range,
    align: "left"
  },
  {
    name: "grip",
    label: "Griff",
    field: (row: GearEntry<Weapon>) => row.data.grip,
    align: "left"
  },
  {
    name: "properties",
    label: "Eigenschaften",
    field: (row: GearEntry<Weapon>) => row.data.properties,
    align: "left"
  },
  {
    name: "weight",
    label: "Gewicht",
    field: (row: GearEntry<Weapon>) => row.data.weight,
    align: "left"
  },
  {
    name: "notes",
    label: "Anmerkungen",
    field: (row: GearEntry<Weapon>) => row.data.notes,
    align: "left"
  },
  { name: "actions", label: "", field: "actions", align: "right" }
];

const dialogOpen = ref(false);
const dialogId = ref<string | null>(null);
const dialogDraft = ref<Weapon>(blankWeapon());

const openNew = () => {
  dialogId.value = null;
  dialogDraft.value = blankWeapon();
  dialogOpen.value = true;
};

const openEdit = (entry: GearEntry<Weapon>) => {
  dialogId.value = entry.id;
  dialogDraft.value = { ...entry.data };
  dialogOpen.value = true;
};

const save = (weapon: Weapon) => {
  if (dialogId.value === null) {
    store.addWeapon(weapon);
  } else {
    store.updateWeapon(dialogId.value, weapon);
  }
  dialogOpen.value = false;
};
</script>
