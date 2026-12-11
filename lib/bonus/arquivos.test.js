import { describe, expect, it } from "vitest";

import { LIMITE_BYTES, categoriaDoPdf, validarArquivos } from "./arquivos.js";

const pdf = (nome, bytes = 10) =>
  new File([new Uint8Array(bytes)], nome, { type: "application/pdf" });

describe("categoriaDoPdf", () => {
  it("reconhece o relatório de metas", () => {
    expect(categoriaDoPdf("VENDAS DE MOTOS POR EQUIPES - nov.pdf")).toBe("metas");
  });

  it("reconhece o relatório de comissões", () => {
    expect(categoriaDoPdf("Comissoes a pagar.pdf")).toBe("vendas");
    expect(categoriaDoPdf("comissoes pagamento.pdf")).toBe("vendas");
  });

  it("classifica o resto como outros", () => {
    expect(categoriaDoPdf("outro.pdf")).toBe("outros");
    expect(categoriaDoPdf("comissoes.pdf")).toBe("outros");
  });
});

describe("validarArquivos", () => {
  it("recusa envio sem arquivos", () => {
    expect(validarArquivos([])).toMatchObject({ ok: false, status: 400 });
  });

  it("recusa arquivo que não é PDF", () => {
    const txt = new File(["oi"], "notas.txt", { type: "text/plain" });
    expect(validarArquivos([pdf("a.pdf"), txt])).toMatchObject({ ok: false, status: 400 });
  });

  it("recusa envio acima de 4 MB", () => {
    const metade = 2.5 * 1024 * 1024;
    expect(LIMITE_BYTES).toBe(4 * 1024 * 1024);
    expect(validarArquivos([pdf("a.pdf", metade), pdf("b.pdf", metade)])).toMatchObject({
      ok: false,
      status: 413,
    });
  });

  it("aceita PDFs dentro do limite", () => {
    const resultado = validarArquivos([pdf("a.pdf"), pdf("B.PDF")]);
    expect(resultado.ok).toBe(true);
    expect(resultado.arquivos).toHaveLength(2);
  });

  it("ignora entradas vazias do formulário", () => {
    const vazio = new File([], "", { type: "application/octet-stream" });
    const resultado = validarArquivos([pdf("a.pdf"), vazio, "texto"]);
    expect(resultado.ok).toBe(true);
    expect(resultado.arquivos).toHaveLength(1);
  });
});
