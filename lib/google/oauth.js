/**
 * Login com Google (OAuth 2.0 para aplicação web), sem bibliotecas:
 * só as URLs oficiais do Google e fetch.
 */

export const ESCOPO_GMAIL = "https://www.googleapis.com/auth/gmail.readonly";

export const ESCOPOS = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  ESCOPO_GMAIL,
];

/**
 * Na tela do Google cada permissão tem sua própria caixa, e a do Gmail pode
 * ficar desmarcada. `escopos` é o campo "scope" da resposta de token
 * (escopos concedidos, separados por espaço).
 */
export function temEscopoGmail(escopos) {
  return String(escopos ?? "").split(/\s+/).includes(ESCOPO_GMAIL);
}

const URL_AUTORIZACAO = "https://accounts.google.com/o/oauth2/v2/auth";
const URL_TOKEN = "https://oauth2.googleapis.com/token";
const URL_PERFIL = "https://www.googleapis.com/oauth2/v2/userinfo";

const DESTINO_PADRAO = "/curriculo";

/** Só aceita caminhos deste próprio site (evita redirecionar para fora). */
export function destinoSeguro(destino) {
  const texto = typeof destino === "string" ? destino : "";
  const interno = texto.startsWith("/") && !texto.startsWith("//") && !texto.startsWith("/\\");
  return interno ? texto : DESTINO_PADRAO;
}

/** Endereço público do sistema, sem barra final. */
export function baseUrl() {
  const configurada = process.env.APP_BASE_URL?.trim();
  if (configurada) return configurada.replace(/\/+$/, "");

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;

  return "http://localhost:3000";
}

export const redirectUri = () => `${baseUrl()}/oauth2callback`;

const base64url = (bytes) => Buffer.from(bytes).toString("base64url");

export function gerarState() {
  return base64url(crypto.getRandomValues(new Uint8Array(24)));
}

/** Par PKCE (S256): o verifier fica na sessão, o challenge vai para o Google. */
export async function gerarPkce() {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return { verifier, challenge: base64url(new Uint8Array(hash)) };
}

export function urlDeLogin({ redirectUri, state, codeChallenge }) {
  const parametros = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: ESCOPOS.join(" "),
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: "select_account",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  return `${URL_AUTORIZACAO}?${parametros}`;
}

async function pedirToken(campos) {
  const resposta = await fetch(URL_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      ...campos,
    }),
  });

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(`Google recusou o token: ${dados.error ?? resposta.status}`);
  }

  return dados;
}

/** Troca o código do retorno do Google por tokens. */
export function trocarCodigo({ code, codeVerifier, redirectUri }) {
  return pedirToken({
    grant_type: "authorization_code",
    code,
    code_verifier: codeVerifier,
    redirect_uri: redirectUri,
  });
}

/** Gera um novo access token a partir do refresh token. */
export function renovarToken(refreshToken) {
  return pedirToken({ grant_type: "refresh_token", refresh_token: refreshToken });
}

/** E-mail, nome e foto da conta Google. */
export async function perfilGoogle(accessToken) {
  const resposta = await fetch(URL_PERFIL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!resposta.ok) {
    throw new Error(`Não foi possível ler o perfil do Google (${resposta.status}).`);
  }

  return resposta.json();
}
