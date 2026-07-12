<script setup>
import { ref, onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import formatNumber from "@utils/formatNumber";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";

// Componentes
import Item from "@components/Item.vue";

// Ícones
import Scribble from "@icons/Scribble.vue";

const open = ref(false);
const tank = ref(0);
const price = ref(0);
const pricePerLiter = ref(0);

useNuiEvent("Open", () => {
  open.value = true;
});

useNuiEvent("Update", ({ Tank, Price, PricePerLiter }) => {
  tank.value = Tank;
  price.value = Price;
  pricePerLiter.value = PricePerLiter;
});

useNuiEvent("Close", () => {
  open.value = false;
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      secondaryTertiary: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    currency: { variable: "currency", default: "$" },
  });
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <Transition name="fade">
      <div
        v-if="open"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Scribble
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Scribble
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
        </div>
      </div>
    </Transition>

    <Transition name="fade-left">
      <div
        v-if="open"
        class="absolute bottom-16 left-16 z-50 w-96 flex flex-col items-stretch gap-2"
      >
        <Item title="Combustível" :value="`${Math.floor(tank)}%`" />
        <Item
          variant="secondary"
          title="Preço a pagar"
          :value="`${theme.currency} ${Math.floor(price)}`"
        />
        <Item
          variant="tertiary"
          title="Preço por litro"
          :value="`${theme.currency} ${formatNumber(Math.floor(pricePerLiter))}/L`"
        />
        <div
          :class="[
            'px-7 py-5 rounded-md font-bold text-lg flex items-center justify-center',
            theme.grayscale ? 'bg-white text-from' : 'bg-main text-mainText',
          ]"
        >
          ABASTECENDO
        </div>
      </div>
    </Transition>
  </div>
</template>
