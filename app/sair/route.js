import { NextResponse } from "next/server";

import { criarClienteServidor } from "@/lib/supabase/servidor";

// Só POST: um prefetch de link nunca desloga ninguém. Cada sistema guarda a sua própria sessão.
// Desloga só do Supabase; o login do Google continua com /logout-google.
export async function POST(request) {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
