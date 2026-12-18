"use server";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

import { mensagemDoErroDeLogin } from "@/lib/acesso/conta";
import { destinoDepoisDoLogin } from "@/lib/acesso/porteiro";
import { criarClienteServidor } from "@/lib/supabase/servidor";

const FALHA_GERAL = mensagemDoErroDeLogin(undefined, "");

export async function entrar(_estado, form) {
  const email = String(form.get("email") ?? "");
  const senha = String(form.get("senha") ?? "");
  const destino = String(form.get("destino") ?? "");

  try {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) {
      if (isAuthRetryableFetchError(error)) return { erro: FALHA_GERAL, email };
      return { erro: mensagemDoErroDeLogin(error.code, error.message), email };
    }
  } catch {
    return { erro: FALHA_GERAL, email };
  }

  // redirect lança por design: fica fora do try. O destino é validado de novo aqui.
  redirect(destinoDepoisDoLogin(destino));
}
