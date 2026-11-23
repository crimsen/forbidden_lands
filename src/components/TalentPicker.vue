<template>
  <div>
    <q-input
      v-model="search"
      label="Filter"
      dense
      outlined
      clearable
      debounce="0"
      class="q-mb-sm"
    >
      <template #prepend>
        <q-icon name="mdi-magnify" />
      </template>
    </q-input>

    <q-list separator class="scroll" style="max-height: 60vh">
      <q-expansion-item v-for="talent in options" :key="talent.name" dense>
        <template #header>
          <q-item-section>
            <q-item-label>{{ talent.name }}</q-item-label>
            <q-item-label caption>{{ categoryLabel(talent) }}</q-item-label>
          </q-item-section>
        </template>
        <q-card flat>
          <q-card-section class="q-py-xs">
            <TalentDescription :talent="talent" />
          </q-card-section>
          <q-card-actions align="right">
            <template v-if="allowTeacher && talent.magical">
              <q-btn
                dense
                flat
                size="sm"
                label="mit Lehrer"
                @click="emit('select', talent.name, true)"
              />
              <q-btn
                dense
                flat
                size="sm"
                color="warning"
                label="ohne Lehrer (×3)"
                @click="emit('select', talent.name, false)"
              />
            </template>
            <q-btn
              v-else
              dense
              flat
              size="sm"
              color="primary"
              :label="actionLabel"
              @click="emit('select', talent.name, false)"
            />
          </q-card-actions>
        </q-card>
      </q-expansion-item>
    </q-list>

    <div v-if="!options.length" class="text-caption text-grey-6 q-mt-sm">
      Keine Treffer.
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { Talent } from "@/model/talents";
import TalentDescription from "./TalentDescription.vue";

const props = defineProps<{
  talents: Talent[];
  actionLabel: string;
  allowTeacher?: boolean;
}>();

const emit = defineEmits<{
  select: [name: string, hasTeacher: boolean];
}>();

const search = ref("");

const options = computed(() => {
  const needle = search.value.trim().toLowerCase();
  return props.talents.filter(talent =>
    talent.name.toLowerCase().includes(needle)
  );
});

const categoryLabel = (talent: Talent) =>
  talent.category === "general" ? "Allgemein" : (talent.requirement ?? "");
</script>
