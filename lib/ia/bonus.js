import { generateText, isStepCount } from "ai";

import { categoriaDoPdf } from "../bonus/arquivos.js";
import { ferramentasVendedores } from "./ferramentas.js";
import { modelo, textoFinal } from "./modelo.js";
import { PROMPT_BONUS } from "./prompts.js";

const DESCRICAO_CATEGORIAS =
  "Cada PDF vem identificado pelo nome do arquivo e por uma categoria: " +
  '"metas" = relatório VENDAS DE MOTOS POR EQUIPES (contém a META MÓVEL); ' +
  '"vendas" = relatório de comissões a pagar; "outros" = demais documentos.';

/**
 * Lê os relatórios em PDF (enviados direto ao Gemini) e cadastra ou
 * atualiza os vendedores. `arquivos`: [{ nome, bytes: Uint8Array }].
 */
export async function processarPdfsBonus(arquivos) {
  const conteudo = [
    { type: "text", text: `Estes são os PDFs enviados.\n${DESCRICAO_CATEGORIAS}` },
  ];

  for (const { nome, bytes } of arquivos) {
    conteudo.push(
      { type: "text", text: `Arquivo: ${nome} (categoria: ${categoriaDoPdf(nome)})` },
      { type: "file", mediaType: "application/pdf", data: bytes, filename: nome }
    );
  }

  conteudo.push({
    type: "text",
    text:
      "Extraia as informações e cadastre ou atualize os vendedores " +
      "utilizando as ferramentas disponíveis. Ao terminar, consulte " +
      "os vendedores cadastrados.",
  });

  const resultado = await generateText({
    model: modelo(),
    instructions: PROMPT_BONUS,
    messages: [{ role: "user", content: conteudo }],
    tools: ferramentasVendedores(),
    stopWhen: isStepCount(40),
  });

  return textoFinal(resultado, "Processamento concluído.");
}
