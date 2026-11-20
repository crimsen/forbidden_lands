<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Reittiere</div>
      <q-btn
        v-if="editing"
        dense
        flat
        icon="mdi-plus"
        label="Reittier hinzufügen"
        @click="store.addMount()"
      />
    </div>

    <div v-if="!store.mounts.length" class="text-caption text-grey-6">
      Kein Reittier.
    </div>

    <div v-for="mount in store.mounts" :key="mount.id" class="q-mb-lg">
      <div class="row items-center q-col-gutter-sm q-mb-xs">
        <div class="col">
          <template v-if="editing">
            <q-select
              v-model="mount.animalName"
              :options="animalNames"
              label="Tier"
              dense
              outlined
            />
          </template>
          <div v-else class="text-subtitle2">
            {{ mount.animalName || "Reittier" }}
          </div>
        </div>
        <div class="col">
          <template v-if="editing">
            <q-input v-model="mount.name" label="Name" dense outlined />
          </template>
          <div v-else class="text-body2">{{ mount.name || "–" }}</div>
        </div>
        <div v-if="editing" class="col-auto">
          <q-btn
            dense
            flat
            round
            size="sm"
            icon="mdi-delete"
            color="negative"
            @click="store.removeMount(mount.id)"
          >
            <q-tooltip>Reittier entfernen</q-tooltip>
          </q-btn>
        </div>
      </div>

      <div v-if="statsFor(mount)" class="text-caption text-grey-6 q-mb-xs">
        {{ statsFor(mount) }}
      </div>

      <div class="row items-center q-mb-xs">
        <div class="col text-caption text-grey-6">Traglast</div>
        <div
          class="col-auto text-caption"
          :class="overloaded(mount) ? 'text-negative text-weight-bold' : ''"
        >
          {{ store.mountLoad(mount) }} / {{ store.mountCapacity(mount) }}
        </div>
      </div>
      <q-linear-progress
        :value="loadRatio(mount)"
        :color="overloaded(mount) ? 'negative' : 'primary'"
        track-color="grey-4"
        size="8px"
        rounded
        class="q-mb-xs"
      />

      <q-table
        :rows="rowsOf(mount)"
        :columns="columns"
        :row-key="row => row.id"
        dense
        flat
        bordered
        hide-bottom
        :pagination="{ rowsPerPage: 0 }"
      >
        <template #no-data>
          <div class="text-grey-6 q-pa-sm">Nichts beladen.</div>
        </template>
        <template #body-cell-carrier="cellProps">
          <q-td :props="cellProps">
            <q-select
              :model-value="mount.id"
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
              dense
              flat
              round
              size="sm"
              icon="mdi-delete"
              color="negative"
              @click="store.removeEntry(cellProps.row.id, mount.id)"
            >
              <q-tooltip>Entfernen</q-tooltip>
            </q-btn>
          </q-td>
        </template>
      </q-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { QTableColumn } from "quasar";
import { listGear, type CarrierOption, type MountState } from "@/model/gear";
import { rideableAnimals } from "@/model/animals";
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();
const catalog = useCatalogStore();

const animalNames = computed(() =>
  rideableAnimals(catalog.animals).map(animal => animal.name)
);

const carriers = computed<CarrierOption[]>(() => [
  { label: "Charakter", value: "character" },
  ...store.mounts.map(mount => ({
    label: mount.name || mount.animalName || "Reittier",
    value: mount.id
  }))
]);

const statsFor = (mount: MountState) => {
  const animal = catalog.findAnimal(mount.animalName);
  if (!animal) return "";
  return `Stärke ${animal.strength} · Geschicklichkeit ${animal.agility} · Bewegung ${animal.movement} · ${animal.skills} · Angriff ${animal.attack} (${animal.damage})`;
};

const rowsOf = (mount: MountState) => listGear(mount.gear);

const overloaded = (mount: MountState) =>
  store.mountLoad(mount) > store.mountCapacity(mount);

const loadRatio = (mount: MountState) => {
  const capacity = store.mountCapacity(mount);
  return capacity > 0 ? Math.min(1, store.mountLoad(mount) / capacity) : 1;
};

const columns: QTableColumn[] = [
  { name: "name", label: "Name", field: "name", align: "left" },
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
</script>
