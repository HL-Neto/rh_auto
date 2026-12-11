import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { extrairTextoPdf } from "./texto-pdf.js";

async function pdfCom(paginas) {
  const doc = await PDFDocument.create();
  const fonte = await doc.embedFont(StandardFonts.Helvetica);
  for (const texto of paginas) {
    doc.addPage().drawText(texto, { x: 50, y: 700, size: 12, font: fonte });
  }
  return doc.save();
}

describe("extrairTextoPdf", () => {
  it("extrai o texto de todas as páginas", async () => {
    const texto = await extrairTextoPdf(await pdfCom(["Ana Souza - Vendedora", "Experiência: 3 anos"]));
    expect(texto).toContain("Ana Souza - Vendedora");
    expect(texto).toContain("Experiência: 3 anos");
  });

  it("rejeita bytes que não são PDF com erro", async () => {
    await expect(extrairTextoPdf(new TextEncoder().encode("isto não é pdf"))).rejects.toThrow();
  });
});
