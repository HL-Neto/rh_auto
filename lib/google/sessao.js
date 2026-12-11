import { getIronSession } from "iron-session";
import { cookies } from "next/headers";

import { baseUrl, renovarToken } from "./oauth.js";

const MARGEM_MS = 60_000;
const SETE_DIAS = 7 * 24 * 60 * 60;

/**
 * Sessão do usuário num cookie criptografado e HttpOnly. Guarda os
 * tokens do Google e o perfil; o client_secret nunca vai para o cookie.
 */
export async function obterSessao() {
  const segredo = process.env.SESSION_SECRET;

  if (!segredo || segredo.length < 32) {
    throw new Error("SESSION_SECRET precisa ter pelo menos 32 caracteres.");
  }

  return getIronSession(await cookies(), {
    password: segredo,
    cookieName: "motomar_sessao",
    ttl: SETE_DIAS,
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: baseUrl().startsWith("https://"),
      path: "/",
    },
  });
}

/** Access token ainda válido por mais de 1 minuto, ou null. */
export function tokenValido(sessao, agora = Date.now()) {
  const token = sessao?.token;
  return token?.token && token.expiry - MARGEM_MS > agora ? token.token : null;
}

/** Guarda a resposta de token do Google (mantém o refresh token anterior se não vier outro). */
export function guardarToken(sessao, resposta, agora = Date.now()) {
  sessao.token = {
    token: resposta.access_token,
    refresh_token: resposta.refresh_token ?? sessao.token?.refresh_token ?? null,
    expiry: agora + Number(resposta.expires_in ?? 0) * 1000,
  };
}

/**
 * Access token para chamar o Gmail, renovando quando vencido.
 * Se o Google recusar a renovação, encerra a sessão e devolve null.
 */
export async function obterAccessToken(sessao, { renovar = renovarToken, agora = Date.now() } = {}) {
  const valido = tokenValido(sessao, agora);
  if (valido) return valido;

  const refreshToken = sessao?.token?.refresh_token;
  if (!refreshToken) return null;

  try {
    guardarToken(sessao, await renovar(refreshToken), agora);
    await sessao.save();
    return sessao.token.token;
  } catch (erro) {
    console.error("Falha ao renovar o token do Google", erro);
    sessao.destroy();
    return null;
  }
}

/** Usuário logado (tem refresh token ou access token válido), ou null. */
export function usuarioDaSessao(sessao, agora = Date.now()) {
  if (!sessao?.token?.refresh_token && !tokenValido(sessao, agora)) {
    return null;
  }

  return { email: sessao.email ?? "", nome: sessao.nome ?? "", foto: sessao.foto ?? "" };
}
