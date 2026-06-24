// true no navegador (dev), false dentro do CEF do FiveM (tem window.invokeNative).
export default function isBrowser() {
  return typeof window !== "undefined" && !window.invokeNative;
}
