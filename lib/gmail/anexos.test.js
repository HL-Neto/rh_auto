import { describe, expect, it } from "vitest";

import {
  ASSUNTOS_CURRICULO,
  cabecalho,
  decodificarBase64Url,
  ehAssuntoDeCurriculo,
  encontrarPdfs,
} from "./anexos.js";

describe("ehAssuntoDeCurriculo", () => {
  it("reconhece assuntos de currículo sem diferenciar maiúsculas", () => {
    expect(ehAssuntoDeCurriculo("Envio de CURRÍCULO")).toBe(true);
    expect(ehAssuntoDeCurriculo("Candidatura à vaga de vendedor")).toBe(true);
    expect(ehAssuntoDeCurriculo("Jovem Aprendiz Pós-Vendas")).toBe(true);
  });

  it("ignora outros assuntos", () => {
    expect(ehAssuntoDeCurriculo("Promoção de fim de ano")).toBe(false);
    expect(ehAssuntoDeCurriculo("")).toBe(false);
    expect(ehAssuntoDeCurriculo(undefined)).toBe(false);
  });

  it("mantém a lista de palavras do sistema antigo", () => {
    expect(ASSUNTOS_CURRICULO).toHaveLength(73);
    expect(ASSUNTOS_CURRICULO).toContain("motorista");
  });
});

describe("cabecalho", () => {
  const headers = [
    { name: "From", value: "Ana <ana@x.com>" },
    { name: "Subject", value: "Currículo" },
  ];

  it("busca o cabeçalho sem diferenciar maiúsculas", () => {
    expect(cabecalho(headers, "from")).toBe("Ana <ana@x.com>");
    expect(cabecalho(headers, "SUBJECT")).toBe("Currículo");
  });

  it("devolve vazio quando não existe", () => {
    expect(cabecalho(headers, "cc")).toBe("");
    expect(cabecalho(undefined, "from")).toBe("");
  });
});

describe("encontrarPdfs", () => {
  it("acha PDFs em partes aninhadas e ignora imagens de assinatura", () => {
    const payload = {
      mimeType: "multipart/mixed",
      parts: [
        {
          mimeType: "multipart/alternative",
          parts: [
            { mimeType: "text/plain", body: { size: 10 } },
            { mimeType: "image/png", filename: "assinatura.png", body: { attachmentId: "img" } },
          ],
        },
        {
          mimeType: "application/octet-stream",
          filename: "CV Ana.PDF",
          body: { attachmentId: "a1" },
        },
        { mimeType: "application/pdf", filename: "", body: { attachmentId: "a2" } },
        { mimeType: "application/pdf", filename: "sem-anexo.pdf", body: { size: 0 } },
      ],
    };

    expect(encontrarPdfs(payload)).toEqual([
      { attachmentId: "a1", filename: "CV Ana.PDF" },
      { attachmentId: "a2", filename: "" },
    ]);
  });

  it("aceita PDF como corpo da própria mensagem", () => {
    const payload = { mimeType: "application/pdf", filename: "cv.pdf", body: { attachmentId: "x" } };
    expect(encontrarPdfs(payload)).toEqual([{ attachmentId: "x", filename: "cv.pdf" }]);
  });

  it("devolve lista vazia sem anexos", () => {
    expect(encontrarPdfs({ mimeType: "text/plain", body: { size: 3 } })).toEqual([]);
    expect(encontrarPdfs(undefined)).toEqual([]);
  });
});

describe("decodificarBase64Url", () => {
  it("decodifica o base64 do Gmail (url-safe, sem padding)", () => {
    const bytes = decodificarBase64Url("JVBERi0xLjQ");
    expect(Buffer.from(bytes).toString("latin1")).toBe("%PDF-1.4");
  });

  it("aceita os caracteres - e _", () => {
    expect(Array.from(decodificarBase64Url("-_8"))).toEqual([0xfb, 0xff]);
  });
});
