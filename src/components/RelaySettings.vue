<template>
  <div class="q-px-md q-pb-sm">
    <div class="row items-center">
      <q-input
        v-model="relayInput"
        class="col"
        dense
        outlined
        label="WSS-Relay-Adresse (optional)"
        placeholder="wss://relay.example.com/bridge/relay"
      />
      <q-btn class="q-ml-sm" color="primary" label="Speichern" @click="save" />
    </div>
    <div class="text-caption text-grey-6 q-mt-xs">
      Standard ist der Relay (wss://owlbear.flaschengeist.dev/bridge/relay),
      damit die Extension die App auch in Chrome erreicht. Für rein lokalen
      Betrieb stattdessen ws://localhost:47823 eintragen.
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useBridgeStore } from "@/stores/bridge";

const bridge = useBridgeStore();
const relayInput = ref(bridge.relayUrl);

const save = () => void bridge.setRelayUrl(relayInput.value);
</script>
