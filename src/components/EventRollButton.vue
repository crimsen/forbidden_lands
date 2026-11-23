<template>
  <q-btn
    flat
    dense
    round
    icon="mdi-dice-d6"
    :disable="!bridge.connected"
    @click="show"
  >
    <q-tooltip>
      {{
        bridge.connected
          ? "Ereigniswurf (T66)"
          : "Owlbear-Extension nicht verbunden"
      }}
    </q-tooltip>
  </q-btn>

  <q-dialog v-model="open">
    <q-card style="min-width: 280px; max-width: 92vw">
      <q-card-section class="text-subtitle1">Ereigniswurf (T66)</q-card-section>

      <q-card-section v-if="loading" class="text-center">
        <q-spinner color="primary" size="2em" />
        <div class="text-caption q-mt-xs">Dice+ würfelt …</div>
      </q-card-section>

      <q-card-section v-else-if="value !== null" class="text-center">
        <div class="text-h4 text-primary">{{ value }}</div>
      </q-card-section>

      <q-card-section v-else-if="notice" class="text-caption text-negative">
        {{ notice }}
      </q-card-section>

      <q-card-section v-else class="text-caption text-grey-6">
        Zwei W6 als Zehner und Einer (11–66).
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat label="Schließen" v-close-popup />
        <q-btn
          color="primary"
          label="Würfeln"
          :loading="loading"
          :disable="!bridge.connected"
          @click="roll"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { RollMessage } from "@/model/bridge";
import { EVENT_ROLL, tableRollValue } from "@/model/roll";
import { useBridgeStore } from "@/stores/bridge";

const bridge = useBridgeStore();

const open = ref(false);
const loading = ref(false);
const value = ref<number | null>(null);
const notice = ref("");

const show = () => {
  value.value = null;
  notice.value = "";
  loading.value = false;
  open.value = true;
};

const roll = async () => {
  loading.value = true;
  value.value = null;
  notice.value = "";
  const message: RollMessage | null = await bridge.roll(
    EVENT_ROLL.notation,
    EVENT_ROLL.label,
    bridge.target
  );
  loading.value = false;
  const result = message?.result?.result;
  const digits = result?.groups[0]?.dice.map(die => die.value) ?? [];
  const rolled =
    digits.length > 0 ? tableRollValue(digits) : result?.totalValue;
  if (rolled === undefined) {
    notice.value = bridge.error || "Der Wurf ist fehlgeschlagen.";
    return;
  }
  value.value = rolled;
};
</script>
