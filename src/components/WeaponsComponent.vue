<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Rüstung &amp; Waffen</div>
      <q-btn
        dense
        flat
        icon="mdi-plus"
        label="Waffe hinzufügen"
        @click="openNew"
      />
    </div>

    <q-table
      :rows="store.weapons"
      :columns="columns"
      row-key="name"
      dense
      flat
      bordered
      :pagination="{ rowsPerPage: 0 }"
      hide-bottom
    >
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
            <q-tooltip>Waffe bearbeiten</q-tooltip>
          </q-btn>
          <q-btn
            v-if="cellProps.row.name !== 'Unbewaffnet'"
            dense
            flat
            round
            size="sm"
            icon="mdi-delete"
            color="negative"
            @click="remove(cellProps.row)"
          >
            <q-tooltip>Waffe entfernen</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <WeaponDialog
      v-model="dialogOpen"
      :weapon="dialogDraft"
      :is-new="dialogIndex === null"
      @save="save"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { QTableColumn } from "quasar";
import WeaponDialog from "./WeaponDialog.vue";
import { blankWeapon, type Weapon } from "@/model/weapons";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

const columns: QTableColumn[] = [
  { name: "name", label: "Name", field: "name", align: "left" },
  { name: "bonus", label: "Bonus", field: "bonus", align: "left" },
  { name: "damage", label: "Schaden", field: "damage", align: "left" },
  { name: "range", label: "Reichweite", field: "range", align: "left" },
  { name: "grip", label: "Griff", field: "grip", align: "left" },
  {
    name: "properties",
    label: "Eigenschaften",
    field: "properties",
    align: "left"
  },
  { name: "weight", label: "Gewicht", field: "weight", align: "left" },
  { name: "notes", label: "Anmerkungen", field: "notes", align: "left" },
  { name: "actions", label: "", field: "actions", align: "right" }
];

const dialogOpen = ref(false);
const dialogIndex = ref<number | null>(null);
const dialogDraft = ref<Weapon>(blankWeapon());

const openNew = () => {
  dialogIndex.value = null;
  dialogDraft.value = blankWeapon();
  dialogOpen.value = true;
};

const openEdit = (weapon: Weapon) => {
  const index = store.weapons.indexOf(weapon);
  if (index < 0) return;
  dialogIndex.value = index;
  dialogDraft.value = { ...weapon };
  dialogOpen.value = true;
};

const remove = (weapon: Weapon) => {
  const index = store.weapons.indexOf(weapon);
  if (index >= 0) store.removeWeapon(index);
};

const save = (weapon: Weapon) => {
  if (dialogIndex.value === null) {
    store.addWeapon(weapon);
  } else {
    store.updateWeapon(dialogIndex.value, weapon);
  }
  dialogOpen.value = false;
};
</script>
