import { acessoGmail } from "@/lib/gmail/acesso";
import { importarCurriculos } from "@/lib/gmail/curriculos";
import { falhaInterna } from "@/lib/http";

export const maxDuration = 300;

/** POST /push?quant_curriculo=20 — importa currículos do Gmail para o Firestore. */
export async function POST(request) {
  const { token, sessao, erro } = await acessoGmail();
  if (erro) return erro;

  const pedida = Number.parseInt(new URL(request.url).searchParams.get("quant_curriculo"), 10);
  const quantidade = Number.isFinite(pedida) && pedida > 0 ? Math.min(pedida, 500) : 20;

  try {
    const { quantidade: importados, resultado } = await importarCurriculos(
      token,
      quantidade,
      sessao.email ?? ""
    );

    return Response.json({
      success: true,
      message: "Processamento dos currículos concluído.",
      quantidade: importados,
      resultado,
    });
  } catch (erroImportacao) {
    return falhaInterna("Erro ao importar currículos", erroImportacao);
  }
}
