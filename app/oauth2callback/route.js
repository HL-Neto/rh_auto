import { NextResponse } from "next/server";

import { perfilGoogle, redirectUri, temEscopoGmail, trocarCodigo } from "@/lib/google/oauth";
import { guardarToken, obterSessao } from "@/lib/google/sessao";
import { urlInterna } from "@/lib/http";

const paraErro = (request, motivo) =>
  NextResponse.redirect(urlInterna(request, `/login-erro?motivo=${motivo}`));

export async function GET(request) {
  const parametros = new URL(request.url).searchParams;

  if (parametros.get("error")) {
    return paraErro(request, "cancelado");
  }

  const sessao = await obterSessao();
  const oauth = sessao.oauth;
  delete sessao.oauth;

  if (!oauth || !parametros.get("code") || parametros.get("state") !== oauth.state) {
    await sessao.save();
    return paraErro(request, "falha");
  }

  try {
    const tokens = await trocarCodigo({
      code: parametros.get("code"),
      codeVerifier: oauth.verifier,
      redirectUri: redirectUri(),
    });

    // A caixa de leitura do Gmail ficou desmarcada na tela do Google:
    // sem ela a triagem não funciona, então o login não é aceito.
    if (!temEscopoGmail(tokens.scope)) {
      await sessao.save();
      return paraErro(request, "permissao");
    }

    const perfil = await perfilGoogle(tokens.access_token);

    guardarToken(sessao, tokens);
    sessao.email = perfil.email ?? "";
    sessao.nome = perfil.name ?? "";
    sessao.foto = perfil.picture ?? "";
    await sessao.save();
  } catch (erro) {
    console.error("Erro ao concluir login com o Google", erro);
    await sessao.save();
    return paraErro(request, "falha");
  }

  return NextResponse.redirect(urlInterna(request, oauth.destino));
}
