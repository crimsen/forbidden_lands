<template>
  <q-btn
    flat
    dense
    round
    size="sm"
    icon="mdi-dice-multiple"
    :disable="!bridge.connected"
    @click="show"
  >
    <q-tooltip>
      {{
        bridge.connected
          ? general
            ? "Freier Wurf"
            : "Würfeln"
          : "Owlbear-Extension nicht verbunden"
      }}
    </q-tooltip>
  </q-btn>

  <q-dialog v-model="open">
    <q-card style="min-width: 320px; max-width: 92vw">
      <q-card-section class="text-subtitle1">{{ rollLabel }}</q-card-section>

      <q-card-section v-if="general" class="q-pt-none">
        <q-input v-model="title" label="Titel" dense outlined />
      </q-card-section>

      <q-card-section class="q-pt-none q-gutter-y-xs">
        <div class="row items-center no-wrap">
          <div class="col">
            Attribut
            <q-select
              v-if="general"
              v-model="generalAttribute"
              :options="catalog.attributes"
              dense
              outlined
              options-dense
              class="q-mt-xs"
            />
            <span v-else class="text-caption text-grey-6">
              · {{ attribute }}
            </span>
          </div>
          <q-btn
            flat
            dense
            round
            size="sm"
            icon="mdi-minus"
            :disable="loading || attributeDice <= 0"
            @click="attributeDice--"
          />
          <div class="text-body2 dice-count">{{ attributeDice }}</div>
          <q-btn
            flat
            dense
            round
            size="sm"
            icon="mdi-plus"
            :disable="loading"
            @click="attributeDice++"
          />
        </div>

        <div v-if="skill || general" class="row items-center no-wrap">
          <div class="col">
            Fertigkeit
            <span v-if="skill" class="text-caption text-grey-6"
              >· {{ skill }}</span
            >
          </div>
          <q-btn
            flat
            dense
            round
            size="sm"
            icon="mdi-minus"
            :disable="loading || skillDice <= 0"
            @click="skillDice--"
          />
          <div class="text-body2 dice-count">{{ skillDice }}</div>
          <q-btn
            flat
            dense
            round
            size="sm"
            icon="mdi-plus"
            :disable="loading"
            @click="skillDice++"
          />
        </div>

        <q-select
          v-model="weaponId"
          :options="weaponOptions"
          label="Waffe"
          dense
          outlined
          emit-value
          map-options
          options-dense
          class="q-mt-xs"
        />

        <div class="row items-center no-wrap">
          <div class="col">
            Waffenwürfel
            <span v-if="selectedWeapon" class="text-caption text-grey-6">
              · {{ selectedWeapon.name }}
            </span>
          </div>
          <q-btn
            flat
            dense
            round
            size="sm"
            icon="mdi-minus"
            :disable="loading || weaponDice <= 0"
            @click="weaponDice--"
          />
          <div class="text-body2 dice-count">{{ weaponDice }}</div>
          <q-btn
            flat
            dense
            round
            size="sm"
            icon="mdi-plus"
            :disable="loading"
            @click="weaponDice++"
          />
        </div>

        <q-select
          v-model="talentNames"
          :options="talentOptions"
          label="Talent (Artefaktwürfel)"
          dense
          outlined
          multiple
          use-chips
          emit-value
          map-options
          options-dense
          class="q-mt-xs"
        />

        <div
          v-for="sides in ARTIFACT_DICE"
          :key="sides"
          class="row items-center no-wrap"
        >
          <div class="col">
            Artefakt W{{ sides }}
            <span class="text-caption text-grey-6">
              · {{ ARTIFACT_CATEGORY[sides] }}
            </span>
          </div>
          <q-btn
            flat
            dense
            round
            size="sm"
            icon="mdi-minus"
            :disable="loading || artifactDice[sides] <= 0"
            @click="artifactDice[sides]--"
          />
          <div class="text-body2 dice-count">{{ artifactDice[sides] }}</div>
          <q-btn
            flat
            dense
            round
            size="sm"
            icon="mdi-plus"
            :disable="loading"
            @click="artifactDice[sides]++"
          />
        </div>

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

        <div class="text-caption text-grey-6">{{ notation }}</div>
        <div v-if="!bridge.connected" class="text-caption text-negative">
          Owlbear-Extension nicht verbunden.
        </div>
      </q-card-section>

      <q-card-section v-if="loading" class="text-center">
        <q-spinner color="primary" size="2em" />
        <div class="text-caption q-mt-xs">Dice+ würfelt …</div>
      </q-card-section>

      <q-card-section v-else-if="result" class="q-pt-none">
        <div class="text-subtitle2">Erfolge: {{ successes }}</div>
        <template v-if="selectedWeapon">
          <div class="text-body2"
            >Basisschaden: {{ selectedWeapon.damage }}</div
          >
          <div class="text-body2">
            Schaden: {{ selectedWeapon.damage }} + {{ successes }} =
            {{ selectedWeapon.damage + successes }}
          </div>
        </template>
        <div
          v-for="(group, index) in poolGroups"
          :key="index"
          class="text-body2"
        >
          <span class="text-grey-6">{{ group.description ?? "Würfel" }}:</span>
          {{ group.dice.map(die => die.value).join(", ") }}
          <span v-if="isArtifactGroup(group)" class="text-grey-6">
            → {{ groupSuccesses(group) }} Erfolge
          </span>
        </div>
        <div v-if="appliedFailuresTotal > 0" class="text-caption text-grey-6">
          Attributschaden bereits verrechnet: {{ appliedFailuresTotal }} Schaden
          · +{{ appliedFailuresTotal }}
          WP
        </div>
        <div v-if="canPush" class="q-mt-sm">
          <div v-if="newFailures > 0" class="text-caption text-grey-6">
            {{ newFailures }} Attributschaden · +{{ newFailures }} WP
          </div>
          <q-btn outline color="primary" :label="pushLabel" @click="push" />
        </div>
        <div v-else class="text-caption text-grey-6">
          Kein weiterer Wurf möglich.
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
          @click="submit"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  ROLL_TARGETS,
  type DiceGroup,
  type DiceResult,
  type RollMessage
} from "@/model/bridge";
import {
  ARTIFACT_CATEGORY,
  ARTIFACT_DICE,
  applyAttributeDamage,
  attributeFailures,
  countSuccesses,
  groupSuccesses,
  isArtifactGroup,
  keptOnPush,
  pushNotation,
  rollNotation,
  type ArtifactDie
} from "@/model/roll";
import { useBridgeStore } from "@/stores/bridge";
import { useCatalogStore } from "@/stores/catalog";
import { useCharacterStore } from "@/stores/character";
import { weaponBonusDice } from "@/model/weapons";
import { talentArtifactDice } from "@/model/talents";

const props = defineProps<{
  /** Ohne Attribut gilt der freie Modus: alle Zähler frei, Titel eingebbar. */
  attribute?: string;
  attributeValue?: number;
  attributeHealth?: number;
  skill?: string;
  skillValue?: number;
}>();

const bridge = useBridgeStore();
const character = useCharacterStore();
const catalog = useCatalogStore();

const general = computed(() => !props.attribute);
/** Attribut, auf das Strapazieren Schaden legt (im freien Modus wählbar). */
const generalAttribute = ref("");
const damageAttribute = computed(
  () => props.attribute ?? (generalAttribute.value || "Attribut")
);
const title = ref("");

const open = ref(false);
const attributeDice = ref(0);
const skillDice = ref(0);
const weaponDice = ref(0);
const weaponId = ref("");
const weaponOptions = computed(() => [
  { label: "Keine Waffe", value: "" },
  ...character.characterGear.weapons.map(entry => ({
    label: `${entry.data.name} (${entry.data.bonus})`,
    value: entry.id
  }))
]);
const selectedWeapon = computed(
  () =>
    character.characterGear.weapons.find(row => row.id === weaponId.value)
      ?.data ?? null
);
// Bonuswürfel der gewählten Waffe automatisch als Waffenwürfel übernehmen.
watch(weaponId, () => {
  weaponDice.value = weaponBonusDice(selectedWeapon.value?.bonus ?? "");
});
const artifactDice = ref<Record<ArtifactDie, number>>({ 8: 0, 10: 0, 12: 0 });
const talentNames = ref<string[]>([]);
const talentOptions = computed(() =>
  character.talents.flatMap(row => {
    const talent = catalog.findTalent(row.name);
    const die = talent ? talentArtifactDice(talent, row.level)[0] : undefined;
    return die ? [{ label: `${row.name} (W${die})`, value: row.name }] : [];
  })
);
// Artefaktwürfel der gewählten Talente automatisch übernehmen.
watch(talentNames, () => {
  artifactDice.value = { 8: 0, 10: 0, 12: 0 };
  for (const name of talentNames.value) {
    const row = character.talents.find(entry => entry.name === name);
    const talent = catalog.findTalent(name);
    if (!row || !talent) continue;
    for (const die of talentArtifactDice(talent, row.level)) {
      artifactDice.value[die]++;
    }
  }
});
const loading = ref(false);
const result = ref<DiceResult | null>(null);
const notice = ref("");
const pushCount = ref(0);
/** Beim Strapazieren behaltene Würfel (1en und Erfolge ≥6). */
const keptDice = ref<DiceGroup[]>([]);
/** Bereits angerechnete Attribut-1en (damit 1en nicht doppelt zählen). */
const appliedFailuresTotal = ref(0);

/** Behaltene + neu gewürfelte Würfel des laufenden Wurfs. */
const poolGroups = computed<DiceGroup[]>(() => [
  ...keptDice.value,
  ...(result.value?.groups ?? [])
]);

const successes = computed(() => countSuccesses(poolGroups.value));

const failures = computed(() =>
  attributeFailures(poolGroups.value, damageAttribute.value)
);

/** Noch nicht verrechnete 1en (die neuen seit dem letzten Push). */
const newFailures = computed(() =>
  Math.max(0, failures.value - appliedFailuresTotal.value)
);

// Hausregel: Strapazieren ist immer möglich; erster Push frei, danach 1 WP –
// und nur Zwerge (WP-Grenze bleibt).
const canPush = computed(
  () =>
    !!result.value &&
    !loading.value &&
    (pushCount.value === 0 ||
      (character.kin === "Zwerge" && character.willpower > 0))
);

const pushLabel = computed(() =>
  pushCount.value === 0 ? "Strapazieren" : "Erneut strapazieren (1 WP)"
);

const rollLabel = computed(() => {
  if (general.value) return title.value.trim() || "Freier Wurf";
  return props.skill
    ? `${props.skill} (${props.attribute})`
    : damageAttribute.value;
});

const notation = computed(() =>
  rollNotation({
    attributeDice: attributeDice.value,
    attribute: damageAttribute.value,
    skillDice: skillDice.value,
    skill: props.skill ?? (general.value ? "Fertigkeit" : undefined),
    weaponDice: weaponDice.value,
    weapon: selectedWeapon.value?.name,
    artifacts: ARTIFACT_DICE.map(sides => ({
      sides,
      dice: artifactDice.value[sides]
    }))
  })
);

const totalDice = computed(
  () =>
    attributeDice.value +
    skillDice.value +
    weaponDice.value +
    ARTIFACT_DICE.reduce((sum, sides) => sum + artifactDice.value[sides], 0)
);

// Im Probe-Dialog geht es nach einem Ergebnis nur über Strapazieren weiter,
// im freien Wurf darf beliebig oft gewürfelt werden.
const canRoll = computed(
  () =>
    bridge.connected &&
    !loading.value &&
    (general.value || !result.value) &&
    totalDice.value > 0
);

const show = () => {
  // Hausregel: Attributschaden senkt die Würfelzahl nicht.
  attributeDice.value = Math.max(0, props.attributeValue ?? 0);
  skillDice.value = Math.max(0, props.skillValue ?? 0);
  weaponDice.value = 0;
  weaponId.value = "";
  artifactDice.value = { 8: 0, 10: 0, 12: 0 };
  talentNames.value = [];
  title.value = "";
  if (!generalAttribute.value)
    generalAttribute.value = catalog.attributes[0] ?? "";
  result.value = null;
  notice.value = "";
  pushCount.value = 0;
  keptDice.value = [];
  appliedFailuresTotal.value = 0;
  open.value = true;
};

/** Attribut-1en verrechnen: Schaden und WP (Hausregel: keine Würfel weniger). */
const applyNewFailures = () => {
  const damage = newFailures.value;
  if (damage > 0) {
    const attribute = character.attributes[damageAttribute.value];
    if (attribute) applyAttributeDamage(attribute, damage);
    character.gainWillpower(damage);
  }
  appliedFailuresTotal.value = failures.value;
  return damage;
};

/** Würfelt die übergebene Notation und zeigt das Ergebnis. */
const performRoll = async (notationText: string) => {
  loading.value = true;
  result.value = null;
  notice.value = "";
  const message: RollMessage | null = await bridge.roll(
    notationText,
    rollLabel.value,
    bridge.target
  );
  loading.value = false;
  if (!message) {
    notice.value = bridge.error || "Der Wurf ist fehlgeschlagen.";
    return;
  }
  result.value = message.result?.result ?? null;
  if (!result.value) notice.value = "Die Antwort enthielt kein Ergebnis.";
};

/** Strapazieren: 1en verrechnen, nur den Rest neu würfeln, Erfolge addieren. */
const push = async () => {
  if (!canPush.value) return;
  if (pushCount.value > 0) character.spendWillpower(1);
  applyNewFailures();
  const next = pushNotation(poolGroups.value);
  keptDice.value = keptOnPush(poolGroups.value);
  pushCount.value++;
  if (next) await performRoll(next);
  else result.value = null;
};

const submit = async () => {
  pushCount.value = 0;
  keptDice.value = [];
  appliedFailuresTotal.value = 0;
  await performRoll(notation.value);
};
</script>

<style scoped>
.dice-count {
  min-width: 2em;
  text-align: center;
}
</style>
