import { describe, expect, it } from "vitest";

import { getScore, normalizarCurriculo, normalizarTitulo, separarAnalise } from "./analise.js";

const ANALISE = `EMAIL DO CANDIDATO:
ana@exemplo.com

**PONTOS POSITIVOS:**
- Experiência com vendas
- Boa comunicação

## COMPATIBILIDADE: 82/100 — boa compatibilidade
Confiabilidade: média

JUSTIFICATIVA:
Tem experiência comercial comprovada.

PRÓXIMA ETAPA:
Entrevista inicial.`;

describe("normalizarTitulo", () => {
  it("remove acentos, pontuação e espaços extras", () => {
    expect(normalizarTitulo("  Próxima   etapa: ")).toBe("PROXIMA ETAPA");
    expect(normalizarTitulo("CNH A/B")).toBe("CNH A/B");
  });
});

describe("separarAnalise", () => {
  it("separa as seções conhecidas na ordem do texto", () => {
    const secoes = separarAnalise(ANALISE);

    expect(secoes.map((s) => s.chave)).toEqual([
      "EMAIL DO CANDIDATO",
      "PONTOS POSITIVOS",
      "COMPATIBILIDADE",
      "JUSTIFICATIVA",
      "PROXIMA ETAPA",
    ]);
    expect(secoes[0]).toEqual({
      titulo: "E-mail do candidato",
      chave: "EMAIL DO CANDIDATO",
      conteudo: ["ana@exemplo.com"],
    });
    expect(secoes[1].conteudo).toEqual(["- Experiência com vendas", "- Boa comunicação"]);
    expect(secoes[2].conteudo[0]).toBe("82/100 — boa compatibilidade");
  });

  it("texto antes do primeiro título vira o resumo", () => {
    const [primeira] = separarAnalise("Candidato promissor.\nPONTOS POSITIVOS:\nX");
    expect(primeira).toEqual({ titulo: "Resumo da análise", chave: "RESUMO", conteudo: ["Candidato promissor."] });
  });

  it("texto vazio não tem seções", () => {
    expect(separarAnalise("")).toEqual([]);
  });
});

describe("getScore", () => {
  it("lê a pontuação de compatibilidade", () => {
    expect(getScore(ANALISE)).toBe(82);
    expect(getScore("COMPATIBILIDADE:\n82/100")).toBe(82);
    expect(getScore("Compatibilidade com a vaga: 70%")).toBe(70);
  });

  it("ignora texto sem pontuação válida", () => {
    expect(getScore("sem nota")).toBeNull();
    expect(getScore("COMPATIBILIDADE: 450")).toBeNull();
  });
});

describe("normalizarCurriculo", () => {
  it("usa o id do documento e o remetente de dentro de conteudo", () => {
    expect(normalizarCurriculo({ id: "m1", conteudo: { remetente: "Ana <a@x.com>", curriculo: "..." } })).toMatchObject({
      id: "m1",
      remetente: "Ana <a@x.com>",
    });
  });

  it("usa um texto padrão quando não há remetente", () => {
    expect(normalizarCurriculo({ id: 7 })).toMatchObject({ id: "7", remetente: "Remetente não informado" });
  });
});
