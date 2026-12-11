const API = "https://gmail.googleapis.com/gmail/v1/users/me";

/** Erro da API do Gmail com o status HTTP (404 = mensagem não está nesta caixa). */
export class ErroGmail extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.name = "ErroGmail";
    this.status = status;
  }
}

/** GET na API do Gmail do usuário logado. `caminho` começa com "/". */
export async function gmailGet(accessToken, caminho) {
  const resposta = await fetch(`${API}${caminho}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });

  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => ({}));
    throw new ErroGmail(
      resposta.status,
      corpo?.error?.message ?? `Gmail respondeu com o status ${resposta.status}.`
    );
  }

  return resposta.json();
}

export const mensagem = (token, id) =>
  gmailGet(token, `/messages/${encodeURIComponent(id)}?format=full`);

export const anexo = (token, messageId, attachmentId) =>
  gmailGet(
    token,
    `/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`
  );

/** IDs das mensagens mais recentes da caixa de entrada. */
export async function idsDaCaixaDeEntrada(token, quantidade) {
  const parametros = new URLSearchParams({ q: "in:inbox", maxResults: String(quantidade) });
  const lista = await gmailGet(token, `/messages?${parametros}`);
  return (lista.messages ?? []).map((m) => m.id);
}
