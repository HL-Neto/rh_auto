import { describe, expect, it } from "vitest";

import { aplicarMudancas, novoVendedor } from "./vendedores.js";

describe("novoVendedor", () => {
  it("monta o documento com números inteiros e o bônus calculado", () => {
    expect(
      novoVendedor({
        nome: "Ana",
        tipo: "interno",
        meta: "10",
        motos: 12,
        pops: 1,
        vendas_card: 2,
        vendas_other: 10,
      })
    ).toEqual({
      nome: "Ana",
      tipo: "interno",
      meta: 10,
      motos: 12,
      pops: 1,
      vendas_card: 2,
      vendas_other: 10,
      bonus: 330,
    });
  });
});

describe("aplicarMudancas", () => {
  const atual = {
    nome: "Ana",
    tipo: "interno",
    meta: 10,
    motos: 12,
    pops: 1,
    vendas_card: 2,
    vendas_other: 10,
    bonus: 330,
  };

  it("ignora campos vazios ou nulos e mantém os valores atuais", () => {
    const dados = aplicarMudancas(atual, { meta: null, motos: "", tipo: "" });
    expect(dados).toEqual({ bonus: 330 });
  });

  it("recalcula o bônus com o registro atual mais as mudanças", () => {
    const dados = aplicarMudancas(atual, { meta: 20 });
    expect(dados).toEqual({ meta: 20, bonus: 0 });
  });

  it("converte números vindos como texto", () => {
    const dados = aplicarMudancas(atual, { vendas_card: "4" });
    expect(dados).toEqual({ vendas_card: 4, bonus: 360 });
  });
});
