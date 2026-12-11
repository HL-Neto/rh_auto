import { erroJson, falhaInterna } from "@/lib/http";
import { analisarCurriculo } from "@/lib/ia/curriculo";

export const maxDuration = 300;

/** POST /analise  { curriculo_id } — análise do currículo pelo Gemini. */
export async function POST(request) {
  try {
    const dados = (await request.json().catch(() => null)) ?? {};
    const curriculoId = dados.curriculo_id;

    if (!curriculoId) {
      return erroJson("O ID do currículo não foi enviado.", 400);
    }

    const resultado = await analisarCurriculo(String(curriculoId));

    if (!resultado || typeof resultado !== "object") {
      return erroJson("A IA retornou um resultado inválido.", 500);
    }

    if (resultado.erro) {
      return erroJson(resultado.erro, 422);
    }

    return Response.json({ success: true, message: "Análise concluída.", resultado });
  } catch (erro) {
    return falhaInterna("Erro na rota /analise", erro);
  }
}
