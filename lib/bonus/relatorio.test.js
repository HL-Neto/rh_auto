import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { formatarReais, gerarRelatorioPdf, vendedoresDoRelatorio } from "./relatorio.js";

const vendedor = (nome, bonus) => ({
  nome,
  tipo: "interno",
  meta: 10,
  motos: 12,
  vendas_card: 2,
  vendas_other: 10,
  bonus,
});

describe("vendedoresDoRelatorio", () => {
  it("omite quem não tem bônus e ordena por nome", () => {
    const lista = vendedoresDoRelatorio([
      vendedor("bruno", 100),
      vendedor("Carla", 0),
      vendedor("Ana", 50),
      { nome: "Davi" },
    ]);

    expect(lista.map((v) => v.nome)).toEqual(["Ana", "bruno"]);
  });
});

describe("formatarReais", () => {
  it("usa o mesmo formato do relatório antigo", () => {
    expect(formatarReais(1234.5)).toBe("R$ 1,234.50");
    expect(formatarReais(0)).toBe("R$ 0.00");
  });
});

describe("gerarRelatorioPdf", () => {
  it("gera um PDF válido", async () => {
    const bytes = await gerarRelatorioPdf([vendedor("Ana", 330)]);
    expect(Buffer.from(bytes.slice(0, 4)).toString()).toBe("%PDF");
  });

  it("quebra a página quando há muitos vendedores", async () => {
    const lista = Array.from({ length: 40 }, (_, i) => vendedor(`Vendedor ${i}`, 100));
    const pdf = await PDFDocument.load(await gerarRelatorioPdf(lista));
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(2);
  });

  it("não quebra com vendedor sem campos nem com acentos no nome", async () => {
    const bytes = await gerarRelatorioPdf([
      { nome: "João Ação", bonus: 15 },
      { bonus: 30 },
    ]);
    expect(bytes.length).toBeGreaterThan(0);
  });
});
