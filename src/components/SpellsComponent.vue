<template>
  <div>
    <div class="text-subtitle1 q-mb-sm">Zauber</div>

    <div v-if="!store.castableSpells.length" class="text-caption text-grey-6">
      Keine Zauber möglich — ein Magietalent (Weg der …) steigern.
    </div>

    <template v-for="discipline in disciplines" :key="discipline">
      <template v-if="spellsOf(discipline).length">
        <div class="text-caption text-grey-6 q-mt-sm">{{ discipline }}</div>
        <q-expansion-item
          v-for="spell in spellsOf(discipline)"
          :key="spell.name"
          dense
          class="q-mb-xs"
        >
          <template #header>
            <q-item-section>
              <div class="row items-center no-wrap full-width">
                <div class="col text-body2">
                  {{ spell.name }}
                  <q-tooltip class="text-body2">{{ tooltip(spell) }}</q-tooltip>
                </div>
                <div class="col-auto text-grey-6 q-mr-sm">
                  Rang {{ spell.rank }}
                </div>
                <q-btn
                  dense
                  flat
                  round
                  size="sm"
                  :icon="
                    store.spellbook.includes(spell.name)
                      ? 'mdi-book-check'
                      : 'mdi-book-plus'
                  "
                  :color="store.spellbook.includes(spell.name) ? 'primary' : ''"
                  @click.stop="toggleSpellbook(spell.name)"
                >
                  <q-tooltip>
                    {{
                      store.spellbook.includes(spell.name)
                        ? "aus dem Zauberbuch entfernen"
                        : "ins Zauberbuch schreiben"
                    }}
                  </q-tooltip>
                </q-btn>
              </div>
            </q-item-section>
          </template>
          <q-card flat>
            <q-card-section class="q-py-xs text-body2">
              {{ spell.effect }}
            </q-card-section>
          </q-card>
        </q-expansion-item>
      </template>
    </template>

    <div class="text-caption text-grey-6 q-mt-md">Zauberbuch</div>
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
import { computed } from "vue";
import {
  disciplineRank,
  type Spell,
  type SpellDiscipline
} from "@/model/spells";
import { useCharacterStore } from "@/stores/character";
import { useCatalogStore } from "@/stores/catalog";

const store = useCharacterStore();
const catalog = useCatalogStore();

const disciplines = computed(() => catalog.spellDisciplines);

const spellsOf = (discipline: SpellDiscipline) =>
  store.castableSpells.filter(spell => spell.discipline === discipline);

const rankOf = (name: string) => catalog.findSpell(name)?.rank;

const toggleSpellbook = (name: string) => {
  if (store.spellbook.includes(name)) store.removeFromSpellbook(name);
  else store.addToSpellbook(name);
};

const tooltip = (spell: Spell) => {
  const rank = disciplineRank(spell.discipline, store.magicRanks);
  const base = `${spell.effect} Rang ${spell.rank} – mindestens 1 WP ausgeben; die ausgegebenen WP sind die anfängliche Machtstufe.`;
  const diff = rank - spell.rank;
  return diff > 0
    ? `${base} Sicheres Zaubern: Talentrang ${rank} → bis zu ${diff} Würfel weniger werfen.`
    : base;
};
</script>
