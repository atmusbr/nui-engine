<script setup>
import { computed } from "vue";
import { theme } from "@stores/theme";
import PumpIcon from "@icons/PumpIcon.vue";

const props = defineProps({
  title: {},
  value: {},
  variant: { default: "default" },
});

const valueClass = computed(() => {
  switch (props.variant) {
    case "secondary":
      return theme.value.grayscale ? "bg-white/20" : "bg-secondary/30";
    case "tertiary":
      return theme.value.grayscale ? "bg-white/30" : "bg-tertiary/30";
    default:
      return theme.value.grayscale ? "bg-white/10" : "bg-main/30";
  }
});
</script>

<template>
  <div
    class="bg-from/40 flex items-center justify-between text-white/50 gap-4 px-7 py-5 rounded-md"
  >
    <div class="flex items-center gap-4 text-xl">
      <PumpIcon class="w-4 h-4" />
      <span>{{ title }}</span>
    </div>
    <div
      :class="[
        'flex items-center justify-center py-1 px-2 rounded',
        valueClass,
      ]"
    >
      {{ value }}
    </div>
  </div>
</template>
