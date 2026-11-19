<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Zauberbuch</div>

    <div v-if="!store.spellbook.length" class="text-caption text-grey-6">
      Noch keine Zauber eingetragen.
    </div>

    <div
      v-for="name in store.spellbook"
      :key="name"
      class="row items-center no-wrap q-py-xs"
    >
      <div class="col text-body2">
        {{ name }}
        <span v-if="rankOf(name)" class="text-grey-6">
          · Rang {{ rankOf(name) }}</span
        >
      </div>
      <q-btn
        dense
        flat
        round
        size="sm"
        icon="mdi-delete"
        color="negative"
        @click="store.removeFromSpellbook(name)"
      >
        <q-tooltip>aus dem Zauberbuch entfernen</q-tooltip>
      </q-btn>
    </div>

    <div class="text-caption text-grey-6 q-mt-sm">
      Hinweis: Die Regel für reduzierte Willenskraftpunkte durch das Zauberbuch
      ist noch offen.
    </div>
  </div>
</template>

<script setup lang="ts">
import { findSpell } from "@/model/spells";
import { useCharacterStore } from "@/stores/character";

const store = useCharacterStore();

const rankOf = (name: string) => findSpell(name)?.rank;
</script>
