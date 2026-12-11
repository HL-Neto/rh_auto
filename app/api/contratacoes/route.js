import { erroJson } from "@/lib/http";
import { listarContratacoes } from "@/lib/rh/registros";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const contratacoes = await listarContratacoes();
    return Response.json({ success: true, quantidade: contratacoes.length, contratacoes });
  } catch (erro) {
    console.error("Erro ao buscar contratações no Firebase", erro);
    return erroJson("Erro ao buscar as contratações.", 500);
  }
}
