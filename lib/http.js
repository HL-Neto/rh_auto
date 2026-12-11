/** Resposta JSON de erro no formato usado pelo front: { success: false, message }. */
export function erroJson(mensagem, status = 500, extra = {}) {
  return Response.json({ success: false, message: mensagem, ...extra }, { status });
}

/** Registra o erro nos logs (Vercel) e responde 500 com a mensagem. */
export function falhaInterna(contexto, erro, mensagem) {
  console.error(contexto, erro);
  return erroJson(mensagem ?? String(erro?.message ?? erro), 500);
}

/**
 * Origem (protocolo + host) que o navegador usou. Lê os cabeçalhos porque
 * o servidor de desenvolvimento do Next troca 127.0.0.1 por localhost em
 * request.url, e atrás de proxy (Vercel) o host real vem em X-Forwarded-*.
 */
export function origemDaRequisicao(request) {
  const url = new URL(request.url);
  const cabecalho = (nome) => request.headers.get(nome)?.split(",")[0].trim();

  const host = cabecalho("x-forwarded-host") || cabecalho("host") || url.host;
  const protocolo = cabecalho("x-forwarded-proto") || url.protocol.replace(":", "");

  return `${protocolo}://${host}`;
}

/** URL absoluta de um caminho deste site, no mesmo host da requisição. */
export function urlInterna(request, caminho) {
  return new URL(caminho, origemDaRequisicao(request));
}
