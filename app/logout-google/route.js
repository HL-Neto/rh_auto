import { NextResponse } from "next/server";

import { obterSessao } from "@/lib/google/sessao";
import { urlInterna } from "@/lib/http";

export async function GET(request) {
  const sessao = await obterSessao();
  sessao.destroy();
  return NextResponse.redirect(urlInterna(request, "/"));
}
