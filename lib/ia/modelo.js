import { createGoogle } from "@ai-sdk/google";

export const MODELO = "gemini-3.5-flash-lite";

let provedor;

/** Modelo Gemini usado em todo o sistema (chave em GEMINI_API_KEY). */
export function modelo() {
  provedor ??= createGoogle({ apiKey: process.env.GEMINI_API_KEY });
  return provedor(MODELO);
}

/** Texto final do agente; se ele terminar sem texto, devolve um aviso padrão. */
export function textoFinal(resultado, padrao) {
  const texto = resultado?.text?.trim();
  return texto || padrao;
}
