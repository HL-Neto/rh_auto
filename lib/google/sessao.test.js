import { describe, expect, it, vi } from "vitest";

import { obterAccessToken, tokenValido, usuarioDaSessao } from "./sessao.js";

const AGORA = 1_000_000_000_000;

function sessaoFalsa(dados = {}) {
  return {
    ...dados,
    save: vi.fn(async () => {}),
    destroy: vi.fn(function () {
      for (const chave of Object.keys(this)) {
        if (typeof this[chave] !== "function") delete this[chave];
      }
    }),
  };
}

describe("tokenValido", () => {
  it("devolve o token que ainda vale por mais de 1 minuto", () => {
    expect(tokenValido({ token: { token: "a", expiry: AGORA + 120_000 } }, AGORA)).toBe("a");
  });

  it("considera vencido o token que expira em menos de 1 minuto", () => {
    expect(tokenValido({ token: { token: "a", expiry: AGORA + 30_000 } }, AGORA)).toBeNull();
    expect(tokenValido({}, AGORA)).toBeNull();
  });
});

describe("usuarioDaSessao", () => {
  it("considera logado quem tem refresh token, mesmo com acesso vencido", () => {
    const sessao = {
      email: "rh@motomar.com",
      nome: "RH",
      foto: "",
      token: { token: "a", refresh_token: "r", expiry: AGORA - 1 },
    };
    expect(usuarioDaSessao(sessao, AGORA)).toEqual({ email: "rh@motomar.com", nome: "RH", foto: "" });
  });

  it("sessão vazia não tem usuário", () => {
    expect(usuarioDaSessao({}, AGORA)).toBeNull();
  });
});

describe("obterAccessToken", () => {
  it("usa o token atual quando ainda vale", async () => {
    const sessao = sessaoFalsa({ token: { token: "a", refresh_token: "r", expiry: AGORA + 600_000 } });
    const renovar = vi.fn();

    expect(await obterAccessToken(sessao, { renovar, agora: AGORA })).toBe("a");
    expect(renovar).not.toHaveBeenCalled();
  });

  it("renova o token vencido e salva na sessão", async () => {
    const sessao = sessaoFalsa({ token: { token: "velho", refresh_token: "r", expiry: AGORA - 1 } });
    const renovar = vi.fn(async () => ({ access_token: "novo", expires_in: 3600 }));

    expect(await obterAccessToken(sessao, { renovar, agora: AGORA })).toBe("novo");
    expect(renovar).toHaveBeenCalledWith("r");
    expect(sessao.token).toEqual({ token: "novo", refresh_token: "r", expiry: AGORA + 3_600_000 });
    expect(sessao.save).toHaveBeenCalled();
  });

  it("encerra a sessão quando o Google recusa a renovação", async () => {
    const sessao = sessaoFalsa({ email: "x", token: { token: "v", refresh_token: "r", expiry: AGORA - 1 } });
    const renovar = vi.fn(async () => {
      throw new Error("invalid_grant");
    });

    expect(await obterAccessToken(sessao, { renovar, agora: AGORA })).toBeNull();
    expect(sessao.destroy).toHaveBeenCalled();
  });

  it("sem login devolve null", async () => {
    expect(await obterAccessToken(sessaoFalsa(), { renovar: vi.fn(), agora: AGORA })).toBeNull();
  });
});
