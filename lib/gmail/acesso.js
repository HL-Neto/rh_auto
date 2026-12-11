import { obterAccessToken, obterSessao } from "../google/sessao.js";
import { erroJson } from "../http.js";

/**
 * Token do Gmail do usuário logado. Sem login (ou com a renovação recusada)
 * devolve { erro } com a resposta 401 que o front usa para pedir novo login.
 */
export async function acessoGmail() {
  const sessao = await obterSessao();
  const token = await obterAccessToken(sessao);

  if (!token) {
    return {
      erro: erroJson("Sua sessão do Google expirou. Entre novamente.", 401, {
        login_required: true,
      }),
    };
  }

  return { token, sessao };
}
