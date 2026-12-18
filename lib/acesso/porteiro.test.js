import { expect, test } from "vitest";
import {
  lerIp,
  ehPrefetch,
  ehNavegacao,
  temCookieDeSessao,
  ehRotaDeLogin,
  ehRotaLivre,
  decidir,
  destinoDepoisDoLogin,
  comTempoLimite,
  consultarAcesso,
  paginaDeAviso,
  opcoesDoCookie,
  comDuracaoDaSessao,
} from "./porteiro.js";

const h = (o) => new Headers(o);

test("lerIp", () => {
  expect(lerIp(h({ "x-real-ip": "200.1.2.3" }))).toBe("200.1.2.3");
  expect(lerIp(h({ "x-forwarded-for": " 200.1.2.3 , 10.0.0.1" }))).toBe("200.1.2.3");
  expect(lerIp(h({ "x-real-ip": "200.1.2.3", "x-forwarded-for": "9.9.9.9" }))).toBe("200.1.2.3");
  expect(lerIp(h({ "x-real-ip": "::ffff:200.1.2.3" }))).toBe("200.1.2.3");
  expect(lerIp(h({ "x-real-ip": "2804:14c:5b::1" }))).toBe("2804:14c:5b::1");
  expect(lerIp(h({ "x-real-ip": "não-é-ip" }))).toBe(null);
  expect(lerIp(h({ "x-real-ip": "   " }))).toBe(null);
  expect(lerIp(h({}))).toBe(null);
});

test("ehPrefetch", () => {
  expect(ehPrefetch(h({ "next-router-prefetch": "1" }))).toBe(true);
  expect(ehPrefetch(h({ "sec-purpose": "prefetch;prerender" }))).toBe(true);
  expect(ehPrefetch(h({ purpose: "prefetch" }))).toBe(true);
  expect(ehPrefetch(h({ accept: "text/html" }))).toBe(false);
});

test("ehNavegacao", () => {
  expect(ehNavegacao(h({ "sec-fetch-mode": "navigate" }))).toBe(true);
  expect(ehNavegacao(h({ "sec-fetch-mode": "cors", rsc: "1" }))).toBe(true);
  expect(ehNavegacao(h({ "sec-fetch-mode": "cors", accept: "*/*" }))).toBe(false);
  expect(ehNavegacao(h({ accept: "text/html,application/xhtml+xml" }))).toBe(true);
  expect(ehNavegacao(h({}))).toBe(false);
});

test("temCookieDeSessao", () => {
  expect(temCookieDeSessao(["sb-abc-auth-token"])).toBe(true);
  expect(temCookieDeSessao(["sb-abc-auth-token.0", "outro"])).toBe(true);
  expect(temCookieDeSessao(["motomar_sessao"])).toBe(false);
});

test("rotas de login e livres", () => {
  expect(ehRotaDeLogin("/login")).toBe(true);
  expect(ehRotaDeLogin("/login/register")).toBe(true);
  expect(ehRotaDeLogin("/login-google")).toBe(false);
  expect(ehRotaDeLogin("/login-erro")).toBe(false);
  expect(ehRotaDeLogin("/criar-conta")).toBe(true);
  expect(ehRotaDeLogin("/criar-conta/x")).toBe(true);
  expect(ehRotaDeLogin("/criar-contas")).toBe(false);
  expect(ehRotaDeLogin("/cadastro")).toBe(false);
  expect(ehRotaLivre("/sair")).toBe(true);
  expect(ehRotaLivre("/sair-agora")).toBe(false);
});

test("decidir", () => {
  const d = (resultado, logado, caminho, busca = "") => decidir({ resultado, logado, caminho, busca });
  expect(d("permitido", true, "/")).toEqual({ tipo: "seguir" });
  expect(d("sem_login", false, "/rh-hub", "?a=1")).toEqual({ tipo: "login", destino: "/rh-hub?a=1" });
  expect(d("sem_login", false, "/login")).toEqual({ tipo: "seguir" });
  expect(d("ip_bloqueado", false, "/login")).toEqual({ tipo: "bloqueado" });
  expect(d("pessoa_bloqueada", true, "/")).toEqual({ tipo: "bloqueado" });
  expect(d("sem_permissao", true, "/")).toEqual({ tipo: "sem_permissao" });
  expect(d("sem_permissao", true, "/login")).toEqual({ tipo: "seguir" });
  // controle de acesso fora do ar: abre para quem tem sessão, login para quem não tem
  expect(d(null, true, "/faq")).toEqual({ tipo: "seguir" });
  expect(d(null, false, "/faq")).toEqual({ tipo: "login", destino: "/faq" });
  expect(d(null, false, "/login")).toEqual({ tipo: "seguir" });
  // /criar-conta se comporta como /login
  expect(d("sem_permissao", true, "/criar-conta")).toEqual({ tipo: "seguir" });
  expect(d("ip_bloqueado", false, "/criar-conta")).toEqual({ tipo: "bloqueado" });
  expect(d(null, false, "/criar-conta")).toEqual({ tipo: "seguir" });
});

test("destinoDepoisDoLogin só aceita página do próprio sistema", () => {
  expect(destinoDepoisDoLogin("/rh-hub?a=1")).toBe("/rh-hub?a=1");
  for (const ruim of [null, undefined, "", "rh-hub", "//site.com", "/\\site.com", "https://site.com", "/login", "/login?de=/x", "/\t/site.com", "/\n/site.com", "/\r/site.com", "/foo/../login", "/..//site.com", "/.//site.com", "/x/..//site.com", "/..//site.com/entrar"])
    expect(destinoDepoisDoLogin(ruim)).toBe("/");
  expect(destinoDepoisDoLogin("/rh-hub?x=1#y")).toBe("/rh-hub?x=1#y");
  expect(destinoDepoisDoLogin("/a/../rh-hub")).toBe("/rh-hub");
});

test("comTempoLimite", async () => {
  expect(await comTempoLimite(Promise.resolve(7), 50)).toBe(7);
  expect(await comTempoLimite(new Promise(() => {}), 20)).toBe(null);
  expect(await comTempoLimite(Promise.reject(new Error("fora do ar")), 50)).toBe(null);
});

test("paginaDeAviso", () => {
  const b = paginaDeAviso("bloqueado");
  expect(b).toMatch(/Acesso bloqueado/);
  expect(b).toMatch(/<form method="post" action="\/sair">/);
  const sp = paginaDeAviso("sem_permissao");
  expect(sp).toMatch(/<title>Acesso ainda não liberado<\/title>/);
  expect(sp).toMatch(/<h1>Acesso ainda não liberado<\/h1>/);
  expect(sp).toContain("Seu acesso a este sistema ainda não foi liberado pelo administrador. Se você acabou de se cadastrar, aguarde a liberação e tente de novo mais tarde.");
  expect(sp).toMatch(/<form method="post" action="\/sair">/);
  expect(sp).not.toMatch(/Você não tem acesso a este sistema/);
  const ind = paginaDeAviso("indisponivel");
  expect(ind).toMatch(/<title>Sistema indisponível<\/title>/);
  expect(ind).toContain("O controle de acesso está com problema. Tente de novo em alguns minutos.");
});

test("opcoesDoCookie", () => {
  expect(opcoesDoCookie({ httpOnly: true, producao: true })).toEqual({ path: "/", sameSite: "lax", httpOnly: true, secure: true, maxAge: 604800 });
  expect(opcoesDoCookie({ httpOnly: false, producao: false })).toEqual({ path: "/", sameSite: "lax", httpOnly: false, secure: false, maxAge: 604800 });
});

test("opcoesDoCookie: httpOnly sem secure", () => {
  const o = opcoesDoCookie({ httpOnly: true, producao: false });
  expect(o.httpOnly).toBe(true);
  expect(o.secure).toBe(false);
});

test("comDuracaoDaSessao", () => {
  expect(comDuracaoDaSessao({ maxAge: 34560000, path: "/", httpOnly: true })).toEqual({ maxAge: 604800, path: "/", httpOnly: true });
  expect(comDuracaoDaSessao({ maxAge: 0 }).maxAge).toBe(0);
  expect(comDuracaoDaSessao({}).maxAge).toBe(604800);
});

// consultarAcesso: cola entre a sessão, o registro e a decisão
const sessaoOk = () => Promise.resolve({ data: { claims: { sub: "x" } }, error: null });
const registroOk = (data) => () => Promise.resolve({ data, error: null });
const base = { ehFalhaDeRede: () => false, nomesDosCookies: [], ms: 200 };
const nuncaTermina = () => new Promise(() => {});

test("consultarAcesso: lerSessao que lança (cookie forjado) não loga", async () => {
  const c = await consultarAcesso({
    ...base,
    nomesDosCookies: ["sb-x-auth-token"],
    lerSessao: () => Promise.reject(new TypeError("alg")),
    registrar: registroOk("sem_login"),
  });
  expect(c.logado).toBe(false);
  expect(decidir({ resultado: null, logado: c.logado, caminho: "/", busca: "" })).toEqual({ tipo: "login", destino: "/" });
});
test("consultarAcesso: lerSessao que lança de forma síncrona não rejeita", async () => {
  const c = await consultarAcesso({
    ...base,
    nomesDosCookies: ["sb-x-auth-token"],
    lerSessao: () => {
      throw new TypeError("sync");
    },
    registrar: registroOk("sem_login"),
  });
  expect(c.logado).toBe(false);
});
test("consultarAcesso: erro de rede decide pelo cookie", async () => {
  const lerSessao = () => Promise.resolve({ data: null, error: new Error("rede") });
  const com = await consultarAcesso({ ...base, ehFalhaDeRede: () => true, nomesDosCookies: ["sb-x-auth-token"], lerSessao, registrar: registroOk(null) });
  const sem = await consultarAcesso({ ...base, ehFalhaDeRede: () => true, nomesDosCookies: ["outro"], lerSessao, registrar: registroOk(null) });
  expect(com.logado).toBe(true);
  expect(sem.logado).toBe(false);
});
test("consultarAcesso: erro que não é de rede não loga", async () => {
  const c = await consultarAcesso({
    ...base,
    nomesDosCookies: ["sb-x-auth-token"],
    lerSessao: () => Promise.resolve({ data: null, error: new Error("jwt ruim") }),
    registrar: registroOk(null),
  });
  expect(c.logado).toBe(false);
});
test("consultarAcesso: claims logam", async () => {
  const c = await consultarAcesso({ ...base, lerSessao: sessaoOk, registrar: registroOk("permitido") });
  expect(c.logado).toBe(true);
});
test("consultarAcesso: lerSessao que nunca termina usa o cookie", async () => {
  const c = await consultarAcesso({ ...base, ms: 20, nomesDosCookies: ["sb-x-auth-token"], lerSessao: nuncaTermina, registrar: registroOk("permitido") });
  expect(c).toEqual({ logado: true, resultado: null, chaveRecusada: false });
});
test("consultarAcesso: registrar que nunca termina mantém logado verificado", async () => {
  const c = await consultarAcesso({ ...base, ms: 20, lerSessao: sessaoOk, registrar: nuncaTermina });
  expect(c).toEqual({ logado: true, resultado: null, chaveRecusada: false });
});
test("consultarAcesso: chave recusada (28000)", async () => {
  const c = await consultarAcesso({
    ...base,
    lerSessao: sessaoOk,
    registrar: () => Promise.resolve({ data: null, error: { code: "28000", message: "x" } }),
  });
  expect(c).toEqual({ logado: true, resultado: null, chaveRecusada: true });
});
test("consultarAcesso: registrar que lança não rejeita", async () => {
  const c = await consultarAcesso({ ...base, lerSessao: sessaoOk, registrar: () => Promise.reject(new Error("boom")) });
  expect(c).toEqual({ logado: true, resultado: null, chaveRecusada: false });
});
test("consultarAcesso: só aceita resultados válidos", async () => {
  const a = await consultarAcesso({ ...base, lerSessao: sessaoOk, registrar: registroOk("permitido") });
  const b = await consultarAcesso({ ...base, lerSessao: sessaoOk, registrar: registroOk("qualquer") });
  expect(a.resultado).toBe("permitido");
  expect(b.resultado).toBe(null);
});
