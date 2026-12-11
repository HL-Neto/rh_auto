/** Converte para inteiro; qualquer valor inválido vira 0. */
export function numero(valor) {
  const n = Math.trunc(Number(valor));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Bônus do vendedor: quando as motos vendidas alcançam a meta,
 * paga R$ 15 por venda no cartão e R$ 30 por venda em outras formas.
 */
export function calcularBonus({ meta, motos, vendas_card, vendas_other }) {
  if (numero(motos) < numero(meta)) {
    return 0;
  }

  return numero(vendas_card) * 15 + numero(vendas_other) * 30;
}
