<template>
  <RuleNote :rules="STEP_RULES.Ausrüstung" />

  <div class="row items-start q-gutter-sm q-mb-md">
    <div class="col">
      <div class="text-caption text-grey-6">Startgeld</div>
      <div class="text-body2">
        Du würfelst <b>{{ gear?.moneyDie ?? "–" }} Silber</b> — trage dein
        Ergebnis ein.
      </div>
    </div>
    <div class="col-auto">
      <q-input
        v-model.number="equipment.rolledSilver"
        type="number"
        min="0"
        label="Silber"
        dense
        outlined
        style="width: 110px"
      />
      <div
        class="text-subtitle2 text-weight-bold q-mt-xs"
        :class="purseCopper < 0 ? 'text-negative' : 'text-primary'"
      >
        Guthaben {{ formatCopper(purseCopper) }}
      </div>
      <div class="text-caption text-grey-6">
        ausgegeben {{ formatCopper(spentCopper) }}
      </div>
    </div>
  </div>

  <div class="text-caption text-grey-6"
    >Startausrüstung des Berufs (gratis)</div
  >
  <div
    v-for="(requirement, index) in requirements"
    :key="index"
    class="q-mb-sm"
  >
    <div class="text-caption text-grey-6">{{
      requirementLabel(requirement)
    }}</div>
    <q-select
      v-if="requirement.options"
      v-model="picks[index]"
      :options="optionsFor(requirement)"
      dense
      outlined
      options-dense
      clearable
      class="q-mt-xs"
    />
  </div>

  <div class="q-mb-sm">
    <div class="text-caption text-grey-6">
      Handelsgegenstände: {{ grantedFree.length }} / {{ freeItemSlots }}
    </div>
    <q-select
      :model-value="null"
      :options="freeItemOptions"
      label="Handelsgegenstand hinzufügen"
      dense
      outlined
      options-dense
      use-input
      input-debounce="0"
      class="q-mt-xs"
      :disable="grantedFree.length >= freeItemSlots"
      @filter="onFreeItemFilter"
      @update:model-value="addFreeItem"
    />
    <div
      v-for="(name, index) in grantedFree"
      :key="name"
      class="row items-center"
    >
      <div class="col text-body2">{{ name }}</div>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-delete"
        color="negative"
        @click="grantedFree.splice(index, 1)"
      />
    </div>
  </div>

  <div class="text-caption text-grey-6 q-mt-sm">Immer dabei</div>
  <div class="text-body2 q-mb-md">
    {{ ALWAYS_GRANTED_ITEMS.join(", ") }} · Vorräte
    {{ suppliesText }}
  </div>

  <q-banner
    v-if="missing.length"
    dense
    class="bg-orange-1 text-orange-9 q-mb-md rounded-borders"
  >
    <div v-for="text in missing" :key="text" class="text-caption">
      • {{ text }}
    </div>
  </q-banner>

  <div class="row items-center">
    <div class="col text-caption text-grey-6">Einkauf</div>
    <q-toggle
      v-model="allowRare"
      dense
      color="warning"
      label="Seltene erlauben"
      class="col-auto"
    >
      <q-tooltip>
        Seltene Gegenstände sind bei der Startausrüstung ausgeschlossen.
      </q-tooltip>
    </q-toggle>
  </div>

  <q-input
    v-model="filter"
    label="Filter"
    dense
    outlined
    clearable
    debounce="0"
    class="q-mt-sm"
  >
    <template #prepend>
      <q-icon name="mdi-magnify" />
    </template>
  </q-input>

  <q-expansion-item
    v-for="section in shopSections"
    :key="section.title"
    dense
    :label="section.title"
    class="q-mt-xs"
  >
    <div
      v-for="entry in section.entries"
      :key="entry.name"
      class="row items-center q-py-xs"
    >
      <div class="col">
        {{ entry.name }}
        <span class="text-caption" :class="rarityClass(entry.rarity)">
          · {{ entry.rarity ?? "–" }}
        </span>
      </div>
      <div class="col-auto text-caption text-grey-6 q-mr-sm">
        {{ formatCopper(entry.cost) }}
      </div>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-cart-plus"
        :disable="!canBuy(entry.cost, entry.rarity)"
        @click="buy(section.kind, entry.name)"
      >
        <q-tooltip>Kaufen</q-tooltip>
      </q-btn>
    </div>
  </q-expansion-item>

  <div v-if="equipment.bought.length" class="q-mt-md">
    <div class="text-caption text-grey-6">Gekauft</div>
    <div
      v-for="(entry, index) in equipment.bought"
      :key="`${entry.name}-${index}`"
      class="row items-center"
    >
      <div class="col text-body2">{{ entry.name }}</div>
      <div class="col-auto text-caption text-grey-6 q-mr-sm">
        {{ formatCopper(purchaseCostCopper(entry, gearCatalog)) }}
      </div>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-delete"
        color="negative"
        @click="equipment.bought.splice(index, 1)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import {
  ALWAYS_GRANTED_ITEMS,
  isPurchasable,
  professionGear,
  purchaseCostCopper,
  STEP_RULES,
  type EquipmentPurchase,
  type EquipmentSetup,
  type GearCatalog,
  type GearRequirement
} from "@/model/creation";
import type { Rarity } from "@/model/items";
import { useCatalogStore } from "@/stores/catalog";
import RuleNote from "./RuleNote.vue";

const props = defineProps<{
  profession: string;
  advanced: boolean;
  equipment: EquipmentSetup;
}>();

const catalog = useCatalogStore();

const allowRare = ref(false);
const grantedFree = ref<string[]>([]);
const picks = ref<(string | null)[]>([]);
const filter = ref("");
const freeItemSearch = ref("");

const gear = computed(() => professionGear(props.profession));
const requirements = computed<GearRequirement[]>(
  () => gear.value?.requirements ?? []
);
const freeItemSlots = computed(() =>
  requirements.value.reduce((total, r) => total + (r.count ?? 0), 0)
);

const gearCatalog = computed<GearCatalog>(() => ({
  weapons: catalog.weapons,
  armor: catalog.armor,
  items: catalog.items
}));

const purseCopper = computed(
  () => props.equipment.rolledSilver * 10 - spentCopper.value
);
const spentCopper = computed(() =>
  props.equipment.bought.reduce(
    (total, purchase) =>
      total + purchaseCostCopper(purchase, gearCatalog.value),
    0
  )
);

const itemOptions = computed(() =>
  catalog.items
    .filter(item => isPurchasable(item.rarity, allowRare.value))
    .map(item => item.name)
);

const freeItemOptions = computed(() =>
  itemOptions.value
    .filter(name => !grantedFree.value.includes(name))
    .filter(name =>
      name.toLowerCase().includes(freeItemSearch.value.toLowerCase())
    )
);

const onFreeItemFilter = (val: string, update: (fn: () => void) => void) => {
  freeItemSearch.value = val;
  update(() => {});
};

const shopSections = computed(() => {
  const needle = filter.value.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(needle);

  return [
    {
      title: "Waffen",
      kind: "weapon" as const,
      entries: catalog.weapons
        .filter(weapon => weapon.price !== null && matches(weapon.name))
        .map(weapon => ({
          name: weapon.name,
          cost: purchaseCostCopper(
            { kind: "weapon", name: weapon.name },
            gearCatalog.value
          ),
          rarity: undefined as Rarity | undefined
        }))
    },
    {
      title: "Rüstung",
      kind: "armor" as const,
      entries: catalog.armor
        .filter(armor => armor.price !== null && matches(armor.name))
        .map(armor => ({
          name: armor.name,
          cost: purchaseCostCopper(
            { kind: "armor", name: armor.name },
            gearCatalog.value
          ),
          rarity: armor.rarity
        }))
    },
    {
      title: "Gegenstände",
      kind: "item" as const,
      entries: catalog.items
        .filter(item => isPurchasable(item.rarity, allowRare.value))
        .filter(item => matches(item.name))
        .map(item => ({
          name: item.name,
          cost: purchaseCostCopper(
            { kind: "item", name: item.name },
            gearCatalog.value
          ),
          rarity: item.rarity
        }))
    }
  ].filter(section => section.entries.length > 0);
});

const missing = computed(() => {
  const texts: string[] = [];
  requirements.value.forEach((requirement, index) => {
    if (requirement.options && !picks.value[index]) {
      texts.push(`Noch wählen: ${requirementLabel(requirement)}`);
    }
  });
  if (grantedFree.value.length < freeItemSlots.value) {
    texts.push(
      `Noch ${freeItemSlots.value - grantedFree.value.length} Handelsgegenstand/-gegenstände wählen.`
    );
  }
  return texts;
});

const suppliesText = computed(
  () =>
    gear.value?.supplies
      .map(supply => `${supply.name} ${supply.die}`)
      .join(", ") || "–"
);

const optionsFor = (requirement: GearRequirement) =>
  requirement.kind === "item"
    ? itemOptions.value.filter(name =>
        (requirement.options ?? []).includes(name)
      )
    : (requirement.options ?? []);

const requirementLabel = (requirement: GearRequirement) =>
  requirement.note ?? `Wähle einen Eintrag (${requirement.kind})`;

const rarityClass = (rarity: Rarity | undefined) => {
  if (rarity === "Selten") return "text-negative";
  if (rarity === "Unüblich") return "text-primary";
  return "text-grey-6";
};

const formatCopper = (copper: number) => {
  const sign = copper < 0 ? "-" : "";
  const total = Math.abs(copper);
  const gold = Math.floor(total / 100);
  const silver = Math.floor((total % 100) / 10);
  const rest = total % 10;

  const parts: string[] = [];
  if (gold) parts.push(`${gold} Gold`);
  if (silver) parts.push(`${silver} Silber`);
  if (rest || parts.length === 0) parts.push(`${rest} Kupfer`);
  return `${sign}${parts.join(" ")}`;
};

const addFreeItem = (name: string | null) => {
  if (!name || grantedFree.value.includes(name)) return;
  grantedFree.value.push(name);
  freeItemSearch.value = "";
};

const buy = (kind: EquipmentPurchase["kind"], name: string) => {
  props.equipment.bought.push({ kind, name });
};

const canBuy = (cost: number, rarity: Rarity | undefined) =>
  isPurchasable(rarity, allowRare.value) &&
  (props.advanced || cost <= purseCopper.value);

const sync = () => {
  const entries: EquipmentPurchase[] = [];

  requirements.value.forEach((requirement, index) => {
    const name = picks.value[index];
    if (!name) return;
    if (requirement.kind === "mount") {
      props.equipment.mount = name;
      return;
    }
    entries.push({ kind: requirement.kind, name });
  });

  for (const name of grantedFree.value) entries.push({ kind: "item", name });
  for (const name of ALWAYS_GRANTED_ITEMS) {
    entries.push({ kind: "item", name });
  }

  props.equipment.granted = entries;
  props.equipment.supplies = (gear.value?.supplies ?? []).map(supply => ({
    ...supply
  }));
};

// Beruf gewechselt: Auswahl zurücksetzen und neu aufbauen.
watch(
  requirements,
  () => {
    picks.value = requirements.value.map(() => null);
    grantedFree.value = [];
    props.equipment.bought = [];
    props.equipment.mount = "";
    sync();
  },
  { immediate: true, deep: true }
);

watch([picks, grantedFree], sync, { deep: true });
watch(allowRare, () => {
  const allowed = new Set(itemOptions.value);
  grantedFree.value = grantedFree.value.filter(name => allowed.has(name));
});
</script>
