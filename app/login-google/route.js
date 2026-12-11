import { NextResponse } from "next/server";

import {
  baseUrl,
  destinoSeguro,
  gerarPkce,
  gerarState,
  redirectUri,
  urlDeLogin,
} from "@/lib/google/oauth";
import { obterSessao } from "@/lib/google/sessao";
import { origemDaRequisicao, urlInterna } from "@/lib/http";

// O Google só devolve o login para o endereço cadastrado (APP_BASE_URL/oauth2callback).
const HOSTS_LOCAIS = ["127.0.0.1", "localhost", "[::1]"];

export async function GET(request) {
  const destino = destinoSeguro(new URL(request.url).searchParams.get("next"));
  const atual = new URL(origemDaRequisicao(request));
  const oficial = baseUrl();

  if (atual.origin !== oficial) {
    // Mesmo computador com outro nome (localhost x 127.0.0.1): troca para o
    // endereço oficial antes de começar, senão o cookie não volta do Google.
    if (HOSTS_LOCAIS.includes(atual.hostname)) {
      return NextResponse.redirect(`${oficial}/login-google?next=${encodeURIComponent(destino)}`);
    }

    const erro = urlInterna(request, "/login-erro");
    erro.searchParams.set("motivo", "endereco");
    erro.searchParams.set("de", atual.origin);
    return NextResponse.redirect(erro);
  }

  const sessao = await obterSessao();
  const state = gerarState();
  const { verifier, challenge } = await gerarPkce();

  sessao.oauth = { state, verifier, destino };
  await sessao.save();

  return NextResponse.redirect(
    urlDeLogin({ redirectUri: redirectUri(), state, codeChallenge: challenge })
  );
}
