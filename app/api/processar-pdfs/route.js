import { validarArquivos } from "@/lib/bonus/arquivos";
import { listarVendedores } from "@/lib/bonus/vendedores";
import { erroJson, falhaInterna } from "@/lib/http";
import { processarPdfsBonus } from "@/lib/ia/bonus";

export const maxDuration = 300;

/** POST /api/processar-pdfs  (multipart, campo "arquivos") → { resultado, vendedores } */
export async function POST(request) {
  const formulario = await request.formData().catch(() => null);

  if (!formulario) {
    return erroJson("Envie os PDFs como formulário (multipart).", 400);
  }

  const validacao = validarArquivos(formulario.getAll("arquivos"));

  if (!validacao.ok) {
    return erroJson(validacao.mensagem, validacao.status);
  }

  try {
    const arquivos = await Promise.all(
      validacao.arquivos.map(async (arquivo) => ({
        nome: arquivo.name,
        bytes: new Uint8Array(await arquivo.arrayBuffer()),
      }))
    );

    const resultado = await processarPdfsBonus(arquivos);
    return Response.json({ resultado, vendedores: await listarVendedores("all") });
  } catch (erro) {
    return falhaInterna("Erro ao processar os PDFs", erro);
  }
}
