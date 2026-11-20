<template>
  <div class="row items-center no-wrap q-py-xs">
    <div class="col">{{ name }}</div>

    <q-input
      v-if="editing"
      v-model.number="value"
      type="number"
      dense
      outlined
      class="col-3"
    />

    <template v-else>
      <div
        class="col-3 text-right"
        :class="draft !== value ? 'text-primary text-weight-bold' : ''"
      >
        {{ draft }}
      </div>
      <q-btn
        flat
        dense
        round
        size="sm"
        icon="mdi-plus"
        :disable="xp < skillRaiseTotal(value, draft + 1)"
        @click="draft++"
      >
        <q-tooltip>Kosten: {{ skillRaiseCost(draft + 1) }} EP</q-tooltip>
      </q-btn>
      <q-btn
        v-if="draft !== value"
        flat
        dense
        round
        size="sm"
        icon="mdi-undo"
        @click="draft = value"
      >
        <q-tooltip>Rückgängig</q-tooltip>
      </q-btn>
      <q-btn
        v-if="draft !== value"
        flat
        dense
        round
        size="sm"
        icon="mdi-check"
        color="positive"
        :disable="xp < skillRaiseTotal(value, draft)"
        @click="emit('confirm')"
      >
        <q-tooltip
          >Bestätigen ({{ skillRaiseTotal(value, draft) }} EP)</q-tooltip
        >
      </q-btn>
    </template>

    <RollButton
      :attribute="attribute"
      :attribute-value="attributeValue"
      :attribute-health="attributeHealth"
      :skill="name"
      :skill-value="value"
    />
  </div>
</template>

<script setup lang="ts">
import RollButton from "./RollButton.vue";
import { skillRaiseCost, skillRaiseTotal } from "@/model/skill";

defineProps<{
  name: string;
  editing: boolean;
  xp: number;
  attribute: string;
  attributeValue: number;
  attributeHealth: number;
}>();
const emit = defineEmits<{ confirm: [] }>();

const draft = defineModel<number>("draft", { required: true });
const value = defineModel<number>("value", { required: true });
</script>
