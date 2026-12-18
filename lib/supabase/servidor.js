import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

import { comDuracaoDaSessao, opcoesDoCookie } from "@/lib/acesso/porteiro";

export async function criarClienteServidor() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chaveAnonima = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !chaveAnonima) {
    throw new Error("Faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  // O Supabase lê a hora atual e chama a rede: só roda na hora do pedido, nunca no pré-render
  await connection();

  const cookieStore = await cookies();

  return createServerClient(url, chaveAnonima, {
    cookieOptions: opcoesDoCookie({ httpOnly: true, producao: process.env.NODE_ENV === "production" }),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, comDuracaoDaSessao(options)));
        } catch {
          // Server Components não gravam cookies; a sessão é renovada no proxy
        }
      },
    },
  });
}
