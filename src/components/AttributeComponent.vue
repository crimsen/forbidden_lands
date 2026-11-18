<template>

  <div class="row q-pa-xs">
    <div v-for="model in modelValue.value">
      <q-checkbox :model-value="modelValue.health >= model" checked-icon="mdi-star-circle"
        unchecked-icon="mdi-star-circle-outline" indeterminate-icon="mdi-star-circle-outline" @click="onClick(model)" />
    </div>
  </div>

</template>
<script setup lang="ts">
import { Attribute } from "@/model";
const modelValue = defineModel<Attribute>({ required: true })

const onClick = (value: number) => {
  console.log("click", value);
  if (value <= modelValue.value.health) {
    modelValue.value.health -= 1;
  } else {
    modelValue.value.health += 1;
  }

}
</script>
