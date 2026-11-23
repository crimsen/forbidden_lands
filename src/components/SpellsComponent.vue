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
          :class="{ 'spell-in-book': inBook(spell.name) }"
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
                    inBook(spell.name) ? 'mdi-book-check' : 'mdi-book-plus'
                  "
                  :color="inBook(spell.name) ? 'primary' : ''"
                  @click.stop="toggleSpellbook(spell.name)"
                >
                  <q-tooltip>
                    {{
                      inBook(spell.name)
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
              <div class="text-caption text-grey-6 q-mb-xs">
                {{ meta(spell) }}
              </div>
              <div style="white-space: pre-line">{{ spell.effect }}</div>
            </q-card-section>
          </q-card>
        </q-expansion-item>
      </template>
    </template>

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

const inBook = (name: string) => store.spellbook.includes(name);

const toggleSpellbook = (name: string) => {
  if (inBook(name)) store.removeFromSpellbook(name);
  else store.addToSpellbook(name);
};

/** Kopfzeile des Zaubers: Reichweite, Dauer und (falls vorhanden) Komponente. */
const meta = (spell: Spell) => {
  const parts = [`Reichweite: ${spell.reach}`, `Dauer: ${spell.duration}`];
  if (spell.component) parts.push(`Komponente: ${spell.component}`);
  return parts.join(" · ");
};

const tooltip = (spell: Spell) => {
  const rank = disciplineRank(spell.discipline, store.magicRanks);
  const base = `Rang ${spell.rank} – mindestens 1 WP ausgeben; die ausgegebenen WP sind die anfängliche Machtstufe.`;
  const diff = rank - spell.rank;
  return diff > 0
    ? `${base} Sicheres Zaubern: Talentrang ${rank} → bis zu ${diff} Würfel weniger werfen.`
    : base;
};
</script>
