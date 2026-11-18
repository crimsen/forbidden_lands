<<template>
  <div class="row" v-for="(_, key) in attributes">
    <div class="col">{{ key }}</div>
    <AttributeComponent v-model="attributes[key]" class="col-8"></AttributeComponent>
  </div>
</template>
  <script setup lang="ts">
  import { ref } from 'vue';
  import AttributeComponent from './AttributeComponent.vue';

  const attributes = ref({
    "Stärke": { value: 5, health: 0 },
    "Geschicklichkeit": { value: 4, health: 0 },
    "Verstand": { value: 2, health: 0 },
    "Empathie": { value: 3, health: 0 }
  })



</script>
