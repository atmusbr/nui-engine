/**
 * Mock de ambiente NUI (FiveM) para rodar no navegador durante o dev.
 *
 * Fora do jogo não existe `GetParentResourceName`, o `fetch` para
 * `https://<resource>/<callback>` não resolve, e o client nunca dispara os
 * `SendNUIMessage`. Este módulo simula tudo isso. Todo o corpo fica atrás de
 * `import.meta.env.DEV && isBrowser()`, então em produção (`vite build`) vira
 * código morto e some do bundle, e dentro do CEF do FiveM não ativa.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-vehicle.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";
  const RESOURCE = "atmus";

  // 1) Stub do resource name (usado por fetchNui/registerTheme).
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  // 2) Intercepta as chamadas NUI (https://<resource>/<callback>).
  const realFetch = window.fetch.bind(window);
  let themeCache = null;
  let mockFuelTimer = null;
  let mockTank = 68;
  let mockPrice = 0;

  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = {};
    }
    return themeCache;
  };

  const callbacks = {
    Theme: () => getTheme(),
    Close: (body) => {
      console.log("[mock] Close", body);
      return {};
    },
    StartFuel: () => {
      if (mockFuelTimer || mockTank >= 100) return false;

      mockFuelTimer = setInterval(() => {
        mockTank = Math.min(100, mockTank + 0.1);
        mockPrice += 1.25;
        send("Update", {
          Tank: mockTank,
          Price: mockPrice,
          PricePerLiter: 1250,
          Fueling: true,
          CanPay: false,
          CanContinue: false,
        });
      }, 100);
      return true;
    },
    StopFuel: () => {
      if (!mockFuelTimer) return false;

      clearInterval(mockFuelTimer);
      mockFuelTimer = null;
      send("Update", {
        Fueling: false,
        CanPay: mockPrice > 0,
        CanContinue: mockTank < 100,
      });
      return true;
    },
    PayFuel: () => {
      if (mockFuelTimer || mockPrice <= 0) return false;

      console.log("[mock] PayFuel");
      setTimeout(() => send("Close"), 0);
      return true;
    },
    CancelFuel: () => {
      console.log("[mock] CancelFuel");
      clearInterval(mockFuelTimer);
      mockFuelTimer = null;
      setTimeout(() => send("Close"), 0);
      return true;
    },
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:atmus|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* corpo não-JSON, ignora */
    }
    const handler = callbacks[method];
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // 3) Favicon + fundo (simula a cena do jogo atrás da NUI transparente).
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  // 4) Helpers para testar pelo console do navegador (window.nui).
  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  window.nui = {
    send,
    open: () => send("Open"),
    close: () => send("Close"),
    update: (Tank, Price, PricePerLiter) =>
      send("Update", { Tank, Price, PricePerLiter }),
  };

  const seed = () => {
    send("Open", { Fueling: false, CanPay: false, CanContinue: false });
    send("Update", { Tank: 68, Price: 0, PricePerLiter: 1250, Fueling: false, CanPay: false, CanContinue: false });

    console.log(
      [
        "%c[mock] Helpers de teste (window.nui):",
        "  nui.open()                          // abre a NUI",
        "  nui.close()                         // fecha",
        "  nui.update(68, 340, 1250)           // Tank% / Preço a pagar / Preço por litro",
        "  nui.send('MeuEvento', { ... })      // evento customizado",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  // Espera o mount/listeners (useNuiEvent registra no onMounted).
  setTimeout(seed, 50);
}
