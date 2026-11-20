<template>
  <div>
    <div class="row items-center q-mb-sm">
      <div class="col text-subtitle1">Reittiere</div>
      <q-btn
        dense
        flat
        icon="mdi-plus"
        label="Reittier hinzufügen"
        @click="dialogOpen = true"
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
              @update:model-value="
                value => store.setMountAnimal(mount.id, value)
              "
            />
          </template>
          <div v-else class="text-subtitle2">
            {{ mount.animalName || "Reittier" }}
            <q-badge v-if="mount.dead" color="negative" class="q-ml-xs">
              tot
            </q-badge>
          </div>
        </div>
        <div class="col">
          <template v-if="editing">
            <q-input v-model="mount.name" label="Name" dense outlined />
          </template>
          <div v-else class="text-body2">{{ mount.name || "–" }}</div>
        </div>
        <div v-if="editing" class="col-auto row items-center no-wrap">
          <q-toggle
            v-model="mount.dead"
            dense
            color="negative"
            label="tot"
            class="q-mr-xs"
          />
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

      <div v-if="descriptionOf(mount)" class="text-caption text-grey-6 q-mb-xs">
        {{ descriptionOf(mount) }}
      </div>

      <div class="row items-center q-mb-xs">
        <div class="col text-body2">Stärke</div>
        <AttributeComponent
          :model-value="mount.strength"
          :editing="editing"
          class="col-auto"
        />
      </div>
      <div class="row items-center q-mb-xs">
        <div class="col text-body2">Geschicklichkeit</div>
        <AttributeComponent
          :model-value="mount.agility"
          :editing="editing"
          class="col-auto"
        />
      </div>

      <div class="row items-center q-col-gutter-sm q-mb-xs">
        <div class="col">
          <q-input
            v-if="editing"
            v-model.number="mount.movement"
            type="number"
            label="Bewegung"
            dense
            outlined
          />
          <div v-else class="text-caption text-grey-6">
            Bewegung {{ mount.movement }}
          </div>
        </div>
        <div class="col">
          <q-input
            v-if="editing"
            v-model="mount.attack"
            label="Angriff"
            dense
            outlined
          />
          <div v-else class="text-caption text-grey-6">
            Angriff {{ mount.attack || "–" }}
          </div>
        </div>
        <div class="col">
          <q-input
            v-if="editing"
            v-model="mount.damage"
            label="Schaden"
            dense
            outlined
          />
          <div v-else class="text-caption text-grey-6">
            Schaden {{ mount.damage || "–" }}
          </div>
        </div>
      </div>

      <div class="text-caption text-grey-6 q-mt-sm">Fertigkeiten</div>
      <div v-if="!skillRows(mount).length" class="text-caption text-grey-6">
        Keine.
      </div>
      <div
        v-for="(skill, index) in skillRows(mount)"
        :key="skill.name"
        class="row items-center no-wrap q-py-xs"
      >
        <div class="col">{{ skill.name }}</div>
        <q-input
          v-if="editing"
          :model-value="skill.value"
          type="number"
          dense
          outlined
          class="col-3"
          @update:model-value="
            value => setSkillValue(mount, index, Number(value))
          "
        />
        <div v-else class="col-3 text-right">{{ skill.value }}</div>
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

    <MountDialog v-model="dialogOpen" @save="addMount" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { QTableColumn } from "quasar";
import AttributeComponent from "./AttributeComponent.vue";
import MountDialog from "./MountDialog.vue";
import { listGear, type CarrierOption, type MountState } from "@/model/gear";
import {
  rideableAnimals,
  parseAnimalSkills,
  formatAnimalSkills
} from "@/model/animals";
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";

defineProps<{ editing: boolean }>();

const store = useCharacterStore();
const catalog = useCatalogStore();

const dialogOpen = ref(false);

const addMount = (animalName: string, mountName: string) => {
  store.addMount(animalName);
  const mount = store.mounts.at(-1);
  if (mount && mountName) store.renameMount(mount.id, mountName);
  dialogOpen.value = false;
};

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

const descriptionOf = (mount: MountState) =>
  catalog.findAnimal(mount.animalName)?.description ?? "";

const skillRows = (mount: MountState) => parseAnimalSkills(mount.skills);

const setSkillValue = (mount: MountState, index: number, value: number) => {
  const rows = parseAnimalSkills(mount.skills);
  const row = rows[index];
  if (!row) return;
  row.value = value;
  mount.skills = formatAnimalSkills(rows);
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
