import { generateText, isStepCount } from "ai";

import { ferramentasVendedores } from "./ferramentas.js";
import { modelo, textoFinal } from "./modelo.js";
import { promptComando } from "./prompts.js";

/** Executa um comando em linguagem natural sobre os vendedores. */
export async function processarComando(texto) {
  const resultado = await generateText({
    model: modelo(),
    instructions: promptComando(texto),
    prompt: texto,
    tools: ferramentasVendedores({ excluir: true }),
    stopWhen: isStepCount(25),
  });

  return textoFinal(resultado, "Comando executado.");
}
