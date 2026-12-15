import { describe, expect, it, vi } from "vitest";

import { guardarToken, obterAccessToken, tokenValido, usuarioDaSessao } from "./sessao.js";

const AGORA = 1_000_000_000_000;
const COM_GMAIL = "openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/gmail.readonly";
const SEM_GMAIL = "openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile";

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
      token: { token: "a", refresh_token: "r", escopos: COM_GMAIL, expiry: AGORA - 1 },
    };
    expect(usuarioDaSessao(sessao, AGORA)).toEqual({ email: "rh@motomar.com", nome: "RH", foto: "" });
  });

  it("sessão sem a permissão do Gmail não conta como logada", () => {
    const sessao = { email: "rh@motomar.com", token: { token: "a", refresh_token: "r", escopos: SEM_GMAIL, expiry: AGORA + 600_000 } };
    expect(usuarioDaSessao(sessao, AGORA)).toBeNull();
  });

  it("sessão antiga, sem os escopos guardados, também pede login de novo", () => {
    const sessao = { email: "rh@motomar.com", token: { token: "a", refresh_token: "r", expiry: AGORA + 600_000 } };
    expect(usuarioDaSessao(sessao, AGORA)).toBeNull();
  });

  it("sessão vazia não tem usuário", () => {
    expect(usuarioDaSessao({}, AGORA)).toBeNull();
  });
});

describe("obterAccessToken", () => {
  it("usa o token atual quando ainda vale", async () => {
    const sessao = sessaoFalsa({ token: { token: "a", refresh_token: "r", escopos: COM_GMAIL, expiry: AGORA + 600_000 } });
    const renovar = vi.fn();

    expect(await obterAccessToken(sessao, { renovar, agora: AGORA })).toBe("a");
    expect(renovar).not.toHaveBeenCalled();
  });

  it("renova o token vencido e salva na sessão", async () => {
    const sessao = sessaoFalsa({ token: { token: "velho", refresh_token: "r", escopos: COM_GMAIL, expiry: AGORA - 1 } });
    const renovar = vi.fn(async () => ({ access_token: "novo", expires_in: 3600 }));

    expect(await obterAccessToken(sessao, { renovar, agora: AGORA })).toBe("novo");
    expect(renovar).toHaveBeenCalledWith("r");
    expect(sessao.token).toEqual({ token: "novo", refresh_token: "r", escopos: COM_GMAIL, expiry: AGORA + 3_600_000 });
    expect(sessao.save).toHaveBeenCalled();
  });

  it("encerra a sessão quando o Google recusa a renovação", async () => {
    const sessao = sessaoFalsa({ email: "x", token: { token: "v", refresh_token: "r", escopos: COM_GMAIL, expiry: AGORA - 1 } });
    const renovar = vi.fn(async () => {
      throw new Error("invalid_grant");
    });

    expect(await obterAccessToken(sessao, { renovar, agora: AGORA })).toBeNull();
    expect(sessao.destroy).toHaveBeenCalled();
  });

  it("sem a permissão do Gmail devolve null e nem tenta renovar", async () => {
    const sessao = sessaoFalsa({ token: { token: "a", refresh_token: "r", escopos: SEM_GMAIL, expiry: AGORA - 1 } });
    const renovar = vi.fn();

    expect(await obterAccessToken(sessao, { renovar, agora: AGORA })).toBeNull();
    expect(renovar).not.toHaveBeenCalled();
  });

  it("sem login devolve null", async () => {
    expect(await obterAccessToken(sessaoFalsa(), { renovar: vi.fn(), agora: AGORA })).toBeNull();
  });
});

describe("guardarToken", () => {
  it("guarda os escopos que o Google concedeu", () => {
    const sessao = {};
    guardarToken(sessao, { access_token: "a", refresh_token: "r", expires_in: 3600, scope: COM_GMAIL }, AGORA);
    expect(sessao.token.escopos).toBe(COM_GMAIL);
  });

  it("mantém os escopos anteriores quando a renovação não os informa", () => {
    const sessao = { token: { token: "v", refresh_token: "r", escopos: COM_GMAIL, expiry: AGORA - 1 } };
    guardarToken(sessao, { access_token: "novo", expires_in: 3600 }, AGORA);
    expect(sessao.token.escopos).toBe(COM_GMAIL);
  });
});
