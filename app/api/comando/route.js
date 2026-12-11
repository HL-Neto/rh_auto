import { listarVendedores } from "@/lib/bonus/vendedores";
import { erroJson, falhaInterna } from "@/lib/http";
import { processarComando } from "@/lib/ia/comando";

export const maxDuration = 300;

/** POST /api/comando  { comando } → { resultado, vendedores } */
export async function POST(request) {
  const dados = await request.json().catch(() => null);
  const comando = String(dados?.comando ?? "").trim();

  if (!comando) {
    return erroJson("Digite um comando para a IA.", 400);
  }

  try {
    const resultado = await processarComando(comando);
    return Response.json({ resultado, vendedores: await listarVendedores("all") });
  } catch (erro) {
    return falhaInterna("Erro ao executar comando da IA", erro);
  }
}
