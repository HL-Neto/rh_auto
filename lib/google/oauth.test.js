import { afterEach, describe, expect, it, vi } from "vitest";

import { ESCOPOS, baseUrl, destinoSeguro, gerarPkce, temEscopoGmail, urlDeLogin } from "./oauth.js";

describe("destinoSeguro", () => {
  it("aceita caminhos internos", () => {
    expect(destinoSeguro("/curriculo")).toBe("/curriculo");
    expect(destinoSeguro("/curriculo?aba=1")).toBe("/curriculo?aba=1");
  });

  it("recusa destinos externos ou vazios", () => {
    expect(destinoSeguro("//evil.com")).toBe("/curriculo");
    expect(destinoSeguro("https://evil.com")).toBe("/curriculo");
    expect(destinoSeguro("/\\evil.com")).toBe("/curriculo");
    expect(destinoSeguro(null)).toBe("/curriculo");
  });
});

describe("baseUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("usa APP_BASE_URL sem barra final", () => {
    vi.stubEnv("APP_BASE_URL", "https://rh.exemplo.com/");
    expect(baseUrl()).toBe("https://rh.exemplo.com");
  });

  it("cai para a URL de produção da Vercel e depois para localhost", () => {
    vi.stubEnv("APP_BASE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "rh-motomar.vercel.app");
    expect(baseUrl()).toBe("https://rh-motomar.vercel.app");

    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(baseUrl()).toBe("http://localhost:3000");
  });
});

describe("urlDeLogin", () => {
  it("pede acesso offline, PKCE e os escopos do Gmail", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-123");
    const url = new URL(
      urlDeLogin({ redirectUri: "http://localhost:3000/oauth2callback", state: "abc", codeChallenge: "xyz" })
    );
    vi.unstubAllEnvs();

    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    const p = url.searchParams;
    expect(p.get("client_id")).toBe("cliente-123");
    expect(p.get("redirect_uri")).toBe("http://localhost:3000/oauth2callback");
    expect(p.get("response_type")).toBe("code");
    expect(p.get("access_type")).toBe("offline");
    expect(p.get("prompt")).toBe("select_account");
    expect(p.get("include_granted_scopes")).toBe("true");
    expect(p.get("state")).toBe("abc");
    expect(p.get("code_challenge")).toBe("xyz");
    expect(p.get("code_challenge_method")).toBe("S256");
    expect(p.get("scope").split(" ")).toEqual(ESCOPOS);
    expect(ESCOPOS).toEqual([
      "openid",
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/gmail.readonly",
    ]);
  });
});

describe("gerarPkce", () => {
  it("gera o challenge S256 do verifier", async () => {
    const { verifier, challenge } = await gerarPkce();
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43,128}$/);

    const { createHash } = await import("node:crypto");
    expect(challenge).toBe(createHash("sha256").update(verifier).digest("base64url"));
  });
});

describe("temEscopoGmail", () => {
  it("aceita a resposta do Google que inclui a leitura do Gmail", () => {
    expect(
      temEscopoGmail(
        "openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/gmail.readonly"
      )
    ).toBe(true);
  });

  it("recusa quando a caixa do Gmail não foi marcada na tela do Google", () => {
    // Lista real devolvida pelo Google quando só os dados básicos foram liberados.
    expect(
      temEscopoGmail(
        "email profile https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email openid"
      )
    ).toBe(false);
  });

  it("recusa quando o Google não informa os escopos", () => {
    expect(temEscopoGmail(undefined)).toBe(false);
    expect(temEscopoGmail("")).toBe(false);
  });
});
