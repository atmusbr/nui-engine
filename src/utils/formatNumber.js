// Formatter reusado (construir Intl a cada chamada é caro no CEF).
const numberFormatter = new Intl.NumberFormat("pt-BR");

/**
 * Formata um número no padrão pt-BR (separador de milhar).
 * @param {number} value
 * @returns {string}
 */
export default function formatNumber(value) {
  return numberFormatter.format(value);
}
