import { generateText } from "ai";

import { obterCurriculo } from "../gmail/curriculos.js";
import { modelo } from "./modelo.js";
import { promptCurriculo } from "./prompts.js";

/**
 * Análise individual de um currículo pelo Gemini.
 * Retorna { candidato_id, remetente, analise } ou { erro }.
 */
export async function analisarCurriculo(curriculoId) {
  try {
    if (!curriculoId) {
      return { erro: "O ID do currículo não foi informado." };
    }

    const curriculo = await obterCurriculo(curriculoId);

    if (!curriculo) {
      return { erro: `Nenhum currículo foi encontrado com o ID ${curriculoId}.` };
    }

    // Os dados podem estar dentro de "conteudo".
    const dados = curriculo.conteudo ?? curriculo;

    if (typeof dados !== "object" || dados === null) {
      return { erro: "O documento do currículo possui formato inválido." };
    }

    const texto = typeof dados.curriculo === "string" ? dados.curriculo : "";
    const remetente = dados.remetente ?? "Não informado";

    if (!texto.trim()) {
      return {
        erro: "O documento foi encontrado, mas não contém texto de currículo para análise.",
      };
    }

    const { text } = await generateText({
      model: modelo(),
      prompt: promptCurriculo({ remetente, texto }),
    });

    if (!text?.trim()) {
      return { erro: "O Gemini retornou uma análise vazia." };
    }

    return { candidato_id: String(curriculoId), remetente, analise: text };
  } catch (erro) {
    console.error(`Erro ao analisar currículo com ID ${curriculoId}`, erro);
    return { erro: String(erro?.message ?? erro) };
  }
}
