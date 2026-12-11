import { describe, expect, it } from "vitest";

import { calcularBonus, numero } from "./calculo.js";

describe("calcularBonus", () => {
  it("paga R$15 por venda no cartão e R$30 pelas outras quando bate a meta", () => {
    expect(
      calcularBonus({ meta: 10, motos: 10, vendas_card: 4, vendas_other: 6 })
    ).toBe(240);
  });

  it("não paga bônus abaixo da meta", () => {
    expect(
      calcularBonus({ meta: 10, motos: 9, vendas_card: 4, vendas_other: 5 })
    ).toBe(0);
  });

  it("trata campos ausentes como zero", () => {
    expect(calcularBonus({})).toBe(0);
    expect(calcularBonus({ motos: 3, vendas_card: 3 })).toBe(45);
  });

  it("aceita números vindos como texto", () => {
    expect(
      calcularBonus({ meta: "10", motos: "12", vendas_card: "2", vendas_other: "10" })
    ).toBe(330);
  });
});

describe("numero", () => {
  it("converte para inteiro e usa 0 para valores inválidos", () => {
    expect(numero("7")).toBe(7);
    expect(numero(3.9)).toBe(3);
    expect(numero(null)).toBe(0);
    expect(numero("abc")).toBe(0);
  });
});
