import { erroJson } from "@/lib/http";
import { listarDesligamentos } from "@/lib/rh/registros";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const desligamentos = await listarDesligamentos();
    return Response.json({ success: true, quantidade: desligamentos.length, desligamentos });
  } catch (erro) {
    console.error("Erro ao buscar desligamentos no Firebase", erro);
    return erroJson("Erro ao buscar os desligamentos.", 500);
  }
}
