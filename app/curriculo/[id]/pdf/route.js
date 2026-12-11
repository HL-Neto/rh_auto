import { acessoGmail } from "@/lib/gmail/acesso";
import { ErroGmail } from "@/lib/gmail/cliente";
import { baixarPdfCurriculo, obterCurriculo } from "@/lib/gmail/curriculos";
import { erroJson } from "@/lib/http";

function disposicao(nome) {
  const ascii = nome.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "") || "curriculo.pdf";
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nome)}`;
}

/** GET /curriculo/<id>/pdf — baixa o PDF do candidato direto do Gmail. */
export async function GET(_request, { params }) {
  const { id } = await params;
  const { token, erro } = await acessoGmail();
  if (erro) return erro;

  let resultado;

  try {
    resultado = await baixarPdfCurriculo(token, id);
  } catch (erroGmail) {
    if (erroGmail instanceof ErroGmail && erroGmail.status === 404) {
      const dono = (await obterCurriculo(id).catch(() => null))?.importado_por;

      return erroJson(
        dono
          ? `Este e-mail não está na sua caixa de entrada. Ele foi importado por ${dono}.`
          : "Este e-mail não foi encontrado na sua caixa de entrada do Gmail.",
        404
      );
    }

    console.error("Erro ao baixar PDF do currículo", erroGmail);
    return erroJson("Erro ao buscar o PDF no Gmail.", 500);
  }

  if (!resultado) {
    return erroJson("Nenhum PDF foi encontrado neste e-mail.", 404);
  }

  return new Response(resultado.bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": disposicao(resultado.nome),
    },
  });
}
