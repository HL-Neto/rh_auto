import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import {
  TEMPO_LIMITE_MS,
  comDuracaoDaSessao,
  consultarAcesso,
  decidir,
  ehNavegacao,
  ehPrefetch,
  ehRotaLivre,
  lerIp,
  opcoesDoCookie,
  paginaDeAviso,
} from "@/lib/acesso/porteiro";

const SISTEMA = "rh";

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;

  // 1. Rotas que o porteiro nunca checa
  if (ehRotaLivre(pathname)) return NextResponse.next();

  // 2. Sem as variáveis do Supabase, deixa passar (como funcionava antes do login)
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chaveAnonima = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !chaveAnonima) {
    console.error("Porteiro: faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY; acesso liberado sem checagem.");
    return NextResponse.next();
  }

  // 3. Cliente do Supabase com o adaptador de cookies (a sessão é renovada aqui)
  let response = NextResponse.next({ request });

  let supabase;
  try {
    supabase = createServerClient(url, chaveAnonima, {
      cookieOptions: opcoesDoCookie({ httpOnly: true, producao: process.env.NODE_ENV === "production" }),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, comDuracaoDaSessao(options)));
          Object.entries(headers).forEach(([chave, valor]) => response.headers.set(chave, valor));
        },
      },
    });
  } catch (erro) {
    console.error("Porteiro: não foi possível criar o cliente do Supabase; acesso liberado sem checagem.", erro instanceof Error ? erro.message : "");
    return NextResponse.next();
  }

  // 4. Sessão + registro do acesso, com um prazo único
  const consulta = await consultarAcesso({
    lerSessao: () => supabase.auth.getClaims(),
    registrar: async () => {
      const resposta = await supabase.rpc("registrar_acesso", {
        p_chave: process.env.CHAVE_CONTROLE_ACESSO ?? "",
        p_sistema: SISTEMA,
        p_ip: lerIp(request.headers),
        p_pagina: pathname,
        p_metodo: request.method,
        p_user_agent: request.headers.get("user-agent"),
        p_gravar: !ehPrefetch(request.headers),
      });
      // Nunca registrar a chave no log
      if (resposta.error) console.error("Porteiro: registrar_acesso falhou:", resposta.error.message);
      return resposta;
    },
    ehFalhaDeRede: isAuthRetryableFetchError,
    nomesDosCookies: request.cookies.getAll().map((c) => c.name),
    ms: TEMPO_LIMITE_MS,
  });

  const { logado, resultado } = consulta;

  // 7. Toda resposta nova leva os cookies de `response` (renovação da sessão)
  const comCookies = (nova) => {
    response.cookies.getAll().forEach((cookie) => nova.cookies.set(cookie));
    return nova;
  };

  // Chave do RH recusada: o RH fecha (503), em vez de abrir sem controle
  if (consulta.chaveRecusada) {
    console.error("Controle de acesso: chave do RH recusada — confira CHAVE_CONTROLE_ACESSO");
    if (ehNavegacao(request.headers)) {
      return comCookies(
        new NextResponse(paginaDeAviso("indisponivel"), {
          status: 503,
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
        }),
      );
    }
    return comCookies(NextResponse.json({ erro: "controle_sem_chave" }, { status: 503 }));
  }

  // 6. Decisão
  const decisao = decidir({ resultado, logado, caminho: pathname, busca: search });
  const navegacao = ehNavegacao(request.headers);

  if (decisao.tipo === "seguir") return response;

  if (decisao.tipo === "login") {
    if (navegacao) {
      const destino = new URL(`/login?de=${encodeURIComponent(decisao.destino)}`, request.url);
      return comCookies(NextResponse.redirect(destino));
    }
    return comCookies(NextResponse.json({ erro: "sem_login" }, { status: 401 }));
  }

  if (navegacao) {
    return comCookies(
      new NextResponse(paginaDeAviso(decisao.tipo), {
        status: 403,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
      }),
    );
  }
  return comCookies(NextResponse.json({ erro: decisao.tipo }, { status: 403 }));
}

export const config = {
  // Não roda em arquivos estáticos (JS, CSS, fontes, imagens)
  matcher: ["/((?!_next/static|_next/image|static/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|otf)$).*)"],
};
