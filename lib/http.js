/** Resposta JSON de erro no formato usado pelo front: { success: false, message }. */
export function erroJson(mensagem, status = 500, extra = {}) {
  return Response.json({ success: false, message: mensagem, ...extra }, { status });
}

/** Registra o erro nos logs (Vercel) e responde 500 com a mensagem. */
export function falhaInterna(contexto, erro, mensagem) {
  console.error(contexto, erro);
  return erroJson(mensagem ?? String(erro?.message ?? erro), 500);
}
