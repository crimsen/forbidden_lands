<template>
  <div
    v-for="level in talent.levels"
    :key="level.level"
    class="text-body2"
    :class="
      currentLevel !== undefined && level.level > currentLevel
        ? 'text-grey-5'
        : ''
    "
  >
    <span class="text-weight-medium">Stufe {{ level.level }}:</span>
    {{ level.effect }}
    <span
      v-if="currentLevel !== undefined && level.level > currentLevel"
      class="text-italic"
    >
      (noch nicht erlernt)
    </span>
  </div>
</template>

<script setup lang="ts">
import type { Talent } from "@/model/talents";

defineProps<{ talent: Talent; currentLevel?: number }>();
</script>
