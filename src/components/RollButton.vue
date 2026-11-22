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
      {{ bridge.connected ? "Würfeln" : "Owlbear-Extension nicht verbunden" }}
    </q-tooltip>
  </q-btn>

  <q-dialog v-model="open">
    <q-card style="min-width: 320px; max-width: 92vw">
      <q-card-section class="text-subtitle1">{{ label }}</q-card-section>

      <q-card-section class="q-pt-none q-gutter-y-xs">
        <div class="row items-center no-wrap">
          <div class="col">
            Attribut
            <span class="text-caption text-grey-6">· {{ attribute }}</span>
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

        <div v-if="skill" class="row items-center no-wrap">
          <div class="col">
            Fertigkeit
            <span class="text-caption text-grey-6">· {{ skill }}</span>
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

        <div class="row items-center no-wrap">
          <div class="col">
            Waffe
            <span class="text-caption text-grey-6">· Waffe</span>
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
        <div
          v-for="(group, index) in result.groups"
          :key="index"
          class="text-body2"
        >
          <span class="text-grey-6">{{ group.description ?? "Würfel" }}:</span>
          {{ group.dice.map(die => die.value).join(", ") }}
          <span v-if="isArtifactGroup(group)" class="text-grey-6">
            → {{ groupSuccesses(group) }} Erfolge
          </span>
        </div>
        <div
          v-if="pushCount > 0 && failures > 0"
          class="text-caption text-grey-6"
        >
          Attributschaden bereits verrechnet: {{ failures }} Schaden · +{{
            failures
          }}
          WP
        </div>
        <div v-if="canPush" class="q-mt-sm">
          <div
            v-if="pushCount === 0 && failures > 0"
            class="text-caption text-grey-6"
          >
            {{ failures }} Attributschaden · +{{ failures }} WP ·
            {{ failures }} Attributwürfel weniger
          </div>
          <q-btn outline color="primary" :label="pushLabel" @click="push" />
        </div>
        <div v-else-if="successes === 0" class="text-caption text-grey-6">
          Kein weiterer Wurf ohne Strapazieren.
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
import { computed, ref } from "vue";
import type { DiceResult, RollMessage } from "@/model/bridge";
import {
  ARTIFACT_CATEGORY,
  ARTIFACT_DICE,
  applyAttributeDamage,
  attributeFailures,
  countSuccesses,
  groupSuccesses,
  isArtifactGroup,
  rollNotation,
  type ArtifactDie
} from "@/model/roll";
import { useBridgeStore } from "@/stores/bridge";
import { useCharacterStore } from "@/stores/character";

const props = defineProps<{
  attribute: string;
  attributeValue: number;
  attributeHealth: number;
  skill?: string;
  skillValue?: number;
}>();

const bridge = useBridgeStore();
const character = useCharacterStore();

const open = ref(false);
const attributeDice = ref(0);
const skillDice = ref(0);
const weaponDice = ref(0);
const artifactDice = ref<Record<ArtifactDie, number>>({ 8: 0, 10: 0, 12: 0 });
const loading = ref(false);
const result = ref<DiceResult | null>(null);
const notice = ref("");
const pushCount = ref(0);

const successes = computed(() =>
  result.value ? countSuccesses(result.value.groups) : 0
);

const failures = computed(() =>
  result.value ? attributeFailures(result.value.groups, props.attribute) : 0
);

// Erster Push frei; Zwerge dürfen mit 1 WP pro weiterem Versuch erneut.
const canPush = computed(
  () =>
    !!result.value &&
    !loading.value &&
    successes.value === 0 &&
    (pushCount.value === 0 ||
      (character.kin === "Zwerge" && character.willpower > 0))
);

const pushLabel = computed(() =>
  pushCount.value === 0 ? "Strapazieren" : "Erneut strapazieren (1 WP)"
);

const label = computed(() =>
  props.skill ? `${props.skill} (${props.attribute})` : props.attribute
);

const notation = computed(() =>
  rollNotation({
    attributeDice: attributeDice.value,
    attribute: props.attribute,
    skillDice: skillDice.value,
    skill: props.skill,
    weaponDice: weaponDice.value,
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

// Nach einem Ergebnis geht es nur über Strapazieren weiter.
const canRoll = computed(
  () =>
    bridge.connected && !loading.value && !result.value && totalDice.value > 0
);

const show = () => {
  attributeDice.value = Math.max(
    0,
    props.attributeValue - props.attributeHealth
  );
  skillDice.value = Math.max(0, props.skillValue ?? 0);
  weaponDice.value = 0;
  artifactDice.value = { 8: 0, 10: 0, 12: 0 };
  result.value = null;
  notice.value = "";
  pushCount.value = 0;
  open.value = true;
};

/** Attribut-1en verrechnen: Schaden, WP und weniger Attributwürfel. */
const applyFailures = () => {
  const damage = failures.value;
  if (damage > 0) {
    const attribute = character.attributes[props.attribute];
    if (attribute) applyAttributeDamage(attribute, damage);
    character.gainWillpower(damage);
  }
  attributeDice.value = Math.max(0, attributeDice.value - damage);
  return damage;
};

const push = () => {
  if (!canPush.value) return;
  if (pushCount.value > 0) character.spendWillpower(1);
  // Ein strapazierter Wurf hat seine 1en schon beim Eintreffen verrechnet.
  if (pushCount.value === 0) applyFailures();
  pushCount.value++;
  result.value = null;
  notice.value = "";
};

const submit = async () => {
  loading.value = true;
  result.value = null;
  notice.value = "";
  const message: RollMessage | null = await bridge.roll(
    notation.value,
    label.value
  );
  loading.value = false;
  console.log("[roll] Antwort", JSON.stringify(message, null, 2));
  if (!message) {
    notice.value = bridge.error || "Der Wurf ist fehlgeschlagen.";
    return;
  }
  const rolled = message.result?.result ?? null;
  result.value = rolled;
  console.log("[roll] Ergebnis", rolled);
  if (!rolled) {
    notice.value = "Die Antwort enthielt kein Ergebnis.";
    return;
  }
  // Ein strapazierter Wurf zählt seine Attribut-1en sofort.
  if (pushCount.value > 0) {
    console.log("[roll] Schaden verrechnet", applyFailures());
  }
};
</script>

<style scoped>
.dice-count {
  min-width: 2em;
  text-align: center;
}
</style>
