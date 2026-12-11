import { describe, expect, it } from "vitest";

import { origemDaRequisicao, urlInterna } from "./http.js";

const requisicao = (url, headers = {}) => new Request(url, { headers });

describe("origemDaRequisicao", () => {
  it("usa o Host enviado pelo navegador, não o nome que o servidor deduz", () => {
    const r = requisicao("http://localhost:2000/login-google", { host: "127.0.0.1:2000" });
    expect(origemDaRequisicao(r)).toBe("http://127.0.0.1:2000");
  });

  it("respeita os cabeçalhos do proxy (Vercel)", () => {
    const r = requisicao("http://localhost/login-google", {
      host: "interno:3000",
      "x-forwarded-host": "rh-motomar.vercel.app",
      "x-forwarded-proto": "https",
    });
    expect(origemDaRequisicao(r)).toBe("https://rh-motomar.vercel.app");
  });

  it("sem cabeçalhos, usa a própria URL", () => {
    expect(origemDaRequisicao(requisicao("https://exemplo.com/x"))).toBe("https://exemplo.com");
  });
});

describe("urlInterna", () => {
  it("monta o endereço absoluto no mesmo host da requisição", () => {
    const r = requisicao("http://localhost:2000/oauth2callback", { host: "127.0.0.1:2000" });
    expect(urlInterna(r, "/login-erro?motivo=falha").href).toBe(
      "http://127.0.0.1:2000/login-erro?motivo=falha"
    );
  });
});
