import { describe, expect, it } from "vitest";

import { mapearComLimite } from "./concorrencia.js";

describe("mapearComLimite", () => {
  it("mantém a ordem dos resultados", async () => {
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const resultado = await mapearComLimite([30, 10, 20], 2, async (ms) => {
      await espera(ms);
      return ms * 2;
    });
    expect(resultado).toEqual([60, 20, 40]);
  });

  it("nunca roda mais tarefas ao mesmo tempo do que o limite", async () => {
    let ativas = 0;
    let maximo = 0;

    await mapearComLimite(Array.from({ length: 12 }, (_, i) => i), 5, async () => {
      ativas++;
      maximo = Math.max(maximo, ativas);
      await new Promise((r) => setTimeout(r, 5));
      ativas--;
    });

    expect(maximo).toBe(5);
  });

  it("lista vazia devolve lista vazia", async () => {
    expect(await mapearComLimite([], 3, async () => 1)).toEqual([]);
  });
});
