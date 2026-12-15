import { getIronSession } from "iron-session";
import { cookies } from "next/headers";

import { baseUrl, renovarToken, temEscopoGmail } from "./oauth.js";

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

/**
 * Guarda a resposta de token do Google. Mantém o refresh token e os escopos
 * anteriores quando a resposta (uma renovação) não traz outros.
 */
export function guardarToken(sessao, resposta, agora = Date.now()) {
  sessao.token = {
    token: resposta.access_token,
    refresh_token: resposta.refresh_token ?? sessao.token?.refresh_token ?? null,
    escopos: resposta.scope ?? sessao.token?.escopos ?? "",
    expiry: agora + Number(resposta.expires_in ?? 0) * 1000,
  };
}

/** A sessão só serve para a triagem se o Google liberou a leitura do Gmail. */
const podeLerGmail = (sessao) => temEscopoGmail(sessao?.token?.escopos);

/**
 * Access token para chamar o Gmail, renovando quando vencido.
 * Se o Google recusar a renovação, encerra a sessão e devolve null.
 */
export async function obterAccessToken(sessao, { renovar = renovarToken, agora = Date.now() } = {}) {
  if (!podeLerGmail(sessao)) return null;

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

/**
 * Usuário logado (tem refresh token ou access token válido, com a permissão
 * do Gmail), ou null.
 */
export function usuarioDaSessao(sessao, agora = Date.now()) {
  if (!podeLerGmail(sessao)) return null;

  if (!sessao?.token?.refresh_token && !tokenValido(sessao, agora)) {
    return null;
  }

  return { email: sessao.email ?? "", nome: sessao.nome ?? "", foto: sessao.foto ?? "" };
}
