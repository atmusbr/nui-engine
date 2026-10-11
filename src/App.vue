<script setup>
import { ref, onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import formatNumber from "@utils/formatNumber";
import fetchNui from "@utils/fetchNui";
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
const fueling = ref(false);
const canPay = ref(false);
const canContinue = ref(false);
const busy = ref(false);
const error = ref("");

const updateState = (payload = {}) => {
  tank.value = payload.Tank ?? tank.value;
  price.value = payload.Price ?? price.value;
  pricePerLiter.value = payload.PricePerLiter ?? pricePerLiter.value;
  fueling.value = payload.Fueling ?? fueling.value;
  canPay.value = payload.CanPay ?? canPay.value;
  canContinue.value = payload.CanContinue ?? canContinue.value;
};

const callFuelAction = async (method) => {
  if (busy.value) return;

  busy.value = true;
  error.value = "";

  try {
    const response = await fetchNui(method);
    if (!response?.Ok) {
      error.value = response?.Reason === "payment"
        ? "Pagamento não aprovado. Tente novamente."
        : "Não foi possível concluir esta ação.";
      return;
    }

    if (method === "StartFuel") {
      fueling.value = true;
      canPay.value = false;
      canContinue.value = false;
    } else if (method === "StopFuel") {
      fueling.value = false;
      canPay.value = true;
      canContinue.value = true;
    }
  } catch {
    error.value = "Não foi possível conectar ao abastecimento.";
  } finally {
    busy.value = false;
  }
};

useNuiEvent("Open", (payload = {}) => {
  open.value = true;
  fueling.value = payload.Fueling ?? false;
  canPay.value = payload.CanPay ?? false;
  canContinue.value = payload.CanContinue ?? false;
  error.value = "";
});

useNuiEvent("Update", updateState);

useNuiEvent("Close", () => {
  open.value = false;
  fueling.value = false;
  canPay.value = false;
  canContinue.value = false;
  busy.value = false;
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
          v-if="error"
          class="px-5 py-3 rounded-md bg-red-500/20 text-red-100 text-sm text-center"
        >
          {{ error }}
        </div>
        <div class="grid grid-cols-2 gap-2.5 mt-1">
          <button
            v-if="!fueling && (!canPay || canContinue)"
            type="button"
            :disabled="busy"
            class="col-span-2 min-h-14 px-4 py-3 rounded-md font-bold text-base leading-tight transition-all hover:brightness-110 disabled:opacity-50"
            :class="theme.grayscale ? 'bg-white text-from' : 'bg-main text-mainText'"
            @click="callFuelAction('StartFuel')"
          >
            {{ canContinue ? 'CONTINUAR ABASTECIMENTO' : 'ABASTECER' }}
          </button>
          <button
            v-if="fueling"
            type="button"
            :disabled="busy"
            class="col-span-2 min-h-14 px-4 py-3 rounded-md font-bold text-base leading-tight transition-all hover:brightness-110 disabled:opacity-50"
            :class="theme.grayscale ? 'bg-white text-from' : 'bg-main text-mainText'"
            @click="callFuelAction('StopFuel')"
          >
            PARAR
          </button>
          <button
            v-if="canPay"
            type="button"
            :disabled="busy || price <= 0"
            class="col-span-1 min-h-14 px-4 py-3 rounded-md font-bold text-base leading-tight transition-all hover:brightness-110 disabled:opacity-50"
            :class="theme.grayscale ? 'bg-white text-from' : 'bg-secondary text-from'"
            @click="callFuelAction('PayFuel')"
          >
            {{ busy ? 'PROCESSANDO...' : 'PAGAR' }}
          </button>
          <button
            v-if="open"
            type="button"
            :disabled="busy"
            :class="[
              'min-h-14 px-4 py-3 rounded-md font-bold text-base leading-tight bg-from/70 text-white/70 transition-all hover:bg-from disabled:opacity-50',
              canPay || canContinue ? 'col-span-1' : 'col-span-2',
            ]"
            @click="callFuelAction('CancelFuel')"
          >
            CANCELAR
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
