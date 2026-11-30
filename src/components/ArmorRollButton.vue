<template>
  <q-btn
    flat
    dense
    round
    icon="mdi-shield"
    :disable="!bridge.connected"
    @click="show"
  >
    <q-tooltip>
      {{
        bridge.connected ? "Rüstungswurf" : "Owlbear-Extension nicht verbunden"
      }}
    </q-tooltip>
  </q-btn>

  <q-dialog v-model="open">
    <q-card style="min-width: 320px; max-width: 92vw">
      <q-card-section class="text-subtitle1">Rüstungswurf</q-card-section>

      <q-card-section class="q-pt-none q-gutter-y-xs">
        <div v-if="armorEntries.length === 0" class="text-grey-6">
          Keine Rüstung angelegt.
        </div>
        <div v-else class="text-caption text-grey-6">Rüstungsteile</div>
        <div class="column">
          <q-toggle
            v-for="entry in armorEntries"
            :key="entry.id"
            v-model="selected"
            :val="entry.id"
            :label="labelFor(entry)"
            :disable="entry.data.rating <= 0"
            color="primary"
            dense
          />
        </div>

        <q-input
          v-model.number="damage"
          type="number"
          min="0"
          label="Erlittener Schaden"
          dense
          outlined
          class="q-mt-sm"
        />

        <q-select
          v-model="bridge.target"
          :options="ROLL_TARGETS"
          label="Wurf sichtbar für"
          dense
          outlined
          emit-value
          map-options
          options-dense
        />

        <div class="text-caption text-grey-6">
          {{ totalDice }} W6 (Summe der Rüstungswerte)
        </div>
        <div v-if="!bridge.connected" class="text-caption text-negative">
          Owlbear-Extension nicht verbunden.
        </div>
      </q-card-section>

      <q-card-section v-if="loading" class="text-center">
        <q-spinner color="primary" size="2em" />
        <div class="text-caption q-mt-xs">Dice+ würfelt …</div>
      </q-card-section>

      <q-card-section v-else-if="result" class="q-pt-none">
        <div class="text-subtitle2">
          Rüstung: {{ successes }} Schaden verhindert
        </div>
        <div
          v-for="(group, index) in result.groups"
          :key="index"
          class="text-body2"
        >
          <span class="text-grey-6">{{ group.description ?? "Würfel" }}:</span>
          {{ group.dice.map(die => die.value).join(", ") }}
        </div>

        <div class="text-body2 q-mt-sm"
          >Schaden auf Stärke: {{ effective }}</div
        >
        <div v-if="applied" class="text-caption text-positive">
          Stärkeschaden angerechnet.
        </div>
        <q-btn
          v-else
          outline
          color="primary"
          class="q-mt-sm"
          label="Stärkeschaden anwenden"
          :disable="effective === 0"
          @click="applyDamage"
        />

        <div class="q-mt-md">
          <div v-if="effective === 0" class="text-caption text-grey-6">
            Rüstung hat alles abgefangen – keine Abnutzung.
          </div>
          <template v-else>
            <div class="text-subtitle2">Abnutzung (Einsen)</div>
            <div
              v-for="row in degradationRows"
              :key="row.entry.id"
              class="row items-center no-wrap"
            >
              <div class="col text-body2">{{ row.entry.data.name }}</div>
              <q-btn
                dense
                flat
                round
                size="sm"
                icon="mdi-minus"
                :disable="degradedApplied || row.value <= 0"
                @click="setDegradation(row.entry.id, row.value - 1)"
              />
              <div class="text-body2 dice-count">{{ row.value }}</div>
              <q-btn
                dense
                flat
                round
                size="sm"
                icon="mdi-plus"
                :disable="degradedApplied || row.value >= row.max"
                @click="setDegradation(row.entry.id, row.value + 1)"
              />
            </div>
            <div v-if="degradedApplied" class="text-caption text-positive">
              Abnutzung angerechnet.
            </div>
            <q-btn
              v-else
              outline
              color="primary"
              class="q-mt-sm"
              label="Abnutzung übernehmen"
              :disable="!hasDegradation"
              @click="applyDegradation"
            />
          </template>
        </div>
      </q-card-section>

      <q-card-section
        v-else-if="notice"
        class="q-pt-none text-caption text-negative"
      >
        {{ notice }}
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat label="Schließen" v-close-popup />
        <q-btn
          color="primary"
          label="Würfeln"
          :loading="loading"
          :disable="!canRoll"
          @click="roll"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <q-dialog v-model="confirmingDestroy">
    <q-card style="min-width: 300px">
      <q-card-section class="text-subtitle1">Rüstung zerstört?</q-card-section>
      <q-card-section class="q-pt-none text-body2">
        {{ destroyedNames }} steht bei 0 – aus dem Inventar entfernen?
      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat label="Behalten (0)" @click="keepDestroyed" />
        <q-btn color="negative" label="Entfernen" @click="removeDestroyed" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import {
  ROLL_TARGETS,
  type DiceResult,
  type RollMessage
} from "@/model/bridge";
import {
  applyAttributeDamage,
  countSuccesses,
  diceLabel,
  groupBanes
} from "@/model/roll";
import {
  armorDice,
  armorRollNotation,
  damageAfterArmor,
  type ArmorItem
} from "@/model/armor";
import type { GearEntry } from "@/model/gear";
import { useBridgeStore } from "@/stores/bridge";
import { useCharacterStore } from "@/stores/character";

const bridge = useBridgeStore();
const store = useCharacterStore();

const open = ref(false);
const selected = ref<string[]>([]);
const damage = ref(0);
const loading = ref(false);
const result = ref<DiceResult | null>(null);
const notice = ref("");
const applied = ref(false);
const degradedApplied = ref(false);
const overrides = ref<Record<string, number>>({});
const destroyed = ref<GearEntry<ArmorItem>[]>([]);
const confirmingDestroy = ref(false);

const armorEntries = computed(() => store.characterGear.armor);

const selectedEntries = computed(() =>
  armorEntries.value.filter(entry => selected.value.includes(entry.id))
);

const labelFor = (entry: GearEntry<ArmorItem>) =>
  entry.data.part === "Schild"
    ? `${entry.data.name} (+${entry.data.rating})`
    : `${entry.data.name} (${entry.data.rating})`;

const totalDice = computed(() =>
  armorDice(
    selectedEntries.value.map(entry => entry.data),
    store.naturalArmor
  )
);

const successes = computed(() =>
  result.value ? countSuccesses(result.value.groups) : 0
);

const effective = computed(() =>
  damageAfterArmor(damage.value, successes.value)
);

// Nur wenn Schaden durchkommt, nutzt sich die Rüstung ab: je getragenem Teil
// die Einsen seiner Dice+-Gruppe.
const defaultDegradation = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {};
  if (!result.value || effective.value <= 0) return map;
  for (const entry of selectedEntries.value) {
    const banes = groupBanes(result.value.groups, diceLabel(entry.data.name));
    map[entry.id] = Math.min(banes, entry.data.rating);
  }
  return map;
});

const degradationRows = computed(() =>
  selectedEntries.value
    .filter(entry => entry.data.rating > 0)
    .map(entry => ({
      entry,
      value:
        overrides.value[entry.id] ?? defaultDegradation.value[entry.id] ?? 0,
      max: entry.data.rating
    }))
);

const hasDegradation = computed(() =>
  degradationRows.value.some(row => row.value > 0)
);

const destroyedNames = computed(() =>
  destroyed.value.map(entry => entry.data.name).join(", ")
);

const canRoll = computed(
  () => bridge.connected && !loading.value && totalDice.value > 0
);

const setDegradation = (id: string, value: number) => {
  overrides.value = { ...overrides.value, [id]: Math.max(0, value) };
};

const show = () => {
  selected.value = armorEntries.value.map(entry => entry.id);
  damage.value = 0;
  result.value = null;
  notice.value = "";
  applied.value = false;
  degradedApplied.value = false;
  overrides.value = {};
  open.value = true;
};

const roll = async () => {
  loading.value = true;
  result.value = null;
  notice.value = "";
  applied.value = false;
  degradedApplied.value = false;
  overrides.value = {};
  const message: RollMessage | null = await bridge.roll(
    armorRollNotation(
      selectedEntries.value.map(entry => entry.data),
      store.naturalArmor
    ),
    "Rüstungswurf",
    bridge.target
  );
  loading.value = false;
  const rolled = message?.result?.result ?? null;
  if (!rolled) {
    notice.value = bridge.error || "Der Wurf ist fehlgeschlagen.";
    return;
  }
  result.value = rolled;
};

const applyDamage = () => {
  const attribute = store.attributes["Stärke"];
  if (!attribute) return;
  applyAttributeDamage(attribute, effective.value);
  applied.value = true;
};

const applyDegradation = () => {
  for (const row of degradationRows.value) {
    if (row.value > 0) store.degradeArmor(row.entry.id, row.value);
  }
  degradedApplied.value = true;
  const zero = selectedEntries.value.filter(entry => entry.data.rating <= 0);
  if (zero.length > 0) {
    destroyed.value = zero;
    confirmingDestroy.value = true;
  }
};

const removeDestroyed = () => {
  for (const entry of destroyed.value) store.clearArmor(entry.data.part);
  destroyed.value = [];
  confirmingDestroy.value = false;
};

const keepDestroyed = () => {
  destroyed.value = [];
  confirmingDestroy.value = false;
};
</script>

<style scoped>
.dice-count {
  min-width: 2em;
  text-align: center;
}
</style>
