<script setup>
import { ref, computed, onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import formatNumber from "@utils/formatNumber";
import fetchNui from "@utils/fetchNui";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";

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

const statusLabel = computed(() => {
  if (fueling.value) return "ABASTECENDO"
  if (canPay.value && !canContinue.value) return "TANQUE COMPLETO"
  if (canContinue.value) return "PAUSADO"
  return "PRONTO"
});

const statusDescription = computed(() => {
  if (fueling.value) return "O valor é atualizado em tempo real"
  if (canPay.value && !canContinue.value) return "Confira o total e finalize o pagamento"
  if (canContinue.value) return "Continue ou pague o valor atual"
  return "Inicie o abastecimento quando estiver pronto"
});

const mainActionLabel = computed(() => (
  canContinue.value ? "CONTINUAR ABASTECIMENTO" : "ABASTECER"
));

const tankProgress = computed(() => Math.max(0, Math.min(100, Number(tank.value) || 0)));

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
        class="fuel-panel absolute bottom-16 left-16 z-50 w-96 flex flex-col items-stretch"
      >
        <div class="fuel-heading">
          <span class="fuel-kicker">ABASTECIMENTO</span>
          <div class="fuel-status">
            <span
              :class="[
                'status-dot',
                fueling ? 'is-active' : canContinue ? 'is-paused' : '',
              ]"
            />
            <strong>{{ statusLabel }}</strong>
          </div>
        </div>
        <div class="fuel-overview">
          <div class="fuel-hud">
            <div class="fuel-readout">
              <div class="fuel-readout-heading">
                <div>
                  <span>COMBUSTÍVEL</span>
                  <p>{{ statusDescription }}</p>
                </div>
                <strong>{{ Math.floor(tank) }}<small>%</small></strong>
              </div>

              <div class="fuel-horizontal-gauge">
                <span class="fuel-gauge-mark fuel-gauge-start">E</span>
                <div class="fuel-horizontal-track">
                  <div class="fuel-horizontal-fill" :style="{ width: `${tankProgress}%` }" />
                </div>
                <span class="fuel-gauge-mark fuel-gauge-end">F</span>
              </div>

              <div class="fuel-readout-prices">
                <div class="fuel-price-total">
                  <span>A PAGAR</span>
                  <strong>{{ theme.currency }} {{ Math.floor(price) }}</strong>
                </div>
                <div class="fuel-price-liter">
                  <span>POR LITRO</span>
                  <strong>{{ theme.currency }} {{ formatNumber(Math.floor(pricePerLiter)) }}/L</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="fuel-actions">
          <button
            v-if="fueling || !canPay || canContinue"
            type="button"
            :disabled="busy"
            class="action-button action-primary"
            :class="theme.grayscale ? 'bg-white text-from' : 'bg-main text-mainText'"
            @click="callFuelAction(fueling ? 'StopFuel' : 'StartFuel')"
          >
            {{ fueling ? 'PARAR' : mainActionLabel }}
          </button>
          <div v-else class="action-placeholder">
            <span>ABASTECIMENTO FINALIZADO</span>
          </div>

          <button
            type="button"
            :disabled="busy || !canPay || price <= 0"
            class="action-button action-payment"
            :class="[
              canPay && price > 0
                ? (theme.grayscale ? 'bg-white text-from' : 'bg-secondary text-from')
                : 'bg-from/60 text-white/45',
              canPay && price > 0 ? 'is-ready' : 'is-disabled',
            ]"
            @click="callFuelAction('PayFuel')"
          >
            {{ busy && canPay ? 'PROCESSANDO...' : 'PAGAR' }}
          </button>

          <button
            type="button"
            :disabled="busy"
            class="action-button action-cancel bg-from/70 text-white/70"
            @click="callFuelAction('CancelFuel')"
          >
            CANCELAR
          </button>
        </div>

        <div :class="['fuel-error', { 'has-error': error }]">
          {{ error }}
        </div>
      </div>
    </Transition>
  </div>
</template>
