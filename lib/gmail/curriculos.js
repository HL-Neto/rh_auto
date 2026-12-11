import { mapearComLimite } from "../concorrencia.js";
import { db } from "../firebase.js";
import { cabecalho, decodificarBase64Url, ehAssuntoDeCurriculo, encontrarPdfs } from "./anexos.js";
import { anexo, idsDaCaixaDeEntrada, mensagem } from "./cliente.js";
import { extrairTextoPdf } from "./texto-pdf.js";

const COLECAO = "curriculos";
const CONCORRENCIA = 5;

/** Lê um e-mail e, se for de currículo com PDF, devolve o candidato; senão null. */
async function candidatoDoEmail(token, id) {
  const msg = await mensagem(token, id);
  const headers = msg.payload?.headers;

  if (!ehAssuntoDeCurriculo(cabecalho(headers, "subject"))) return null;

  const [pdf] = encontrarPdfs(msg.payload);
  if (!pdf) return null;

  const { data } = await anexo(token, id, pdf.attachmentId);
  if (!data) return null;

  try {
    return {
      id,
      remetente: cabecalho(headers, "from") || "Não informado",
      nome_arquivo: pdf.filename,
      curriculo: await extrairTextoPdf(decodificarBase64Url(data)),
    };
  } catch (erro) {
    console.error(`PDF ilegível no e-mail ${id}`, erro);
    return null;
  }
}

/**
 * Importa os currículos dos últimos `quantidade` e-mails da caixa de entrada
 * para o Firestore (o ID do documento é o ID da mensagem no Gmail).
 */
export async function importarCurriculos(token, quantidade, importadoPor = "") {
  const ids = await idsDaCaixaDeEntrada(token, quantidade);
  const candidatos = (
    await mapearComLimite(ids, CONCORRENCIA, (id) => candidatoDoEmail(token, id))
  ).filter(Boolean);

  const colecao = db().collection(COLECAO);

  await Promise.all(
    candidatos.map((c) =>
      colecao.doc(String(c.id)).set({
        id: String(c.id),
        importado_por: importadoPor,
        nome_arquivo: c.nome_arquivo,
        conteudo: { remetente: c.remetente, curriculo: c.curriculo },
      })
    )
  );

  return { quantidade: candidatos.length, resultado: { salvos: candidatos.length } };
}

/** Currículos para a listagem (limite de 10, como no sistema antigo). */
export async function listarCurriculos() {
  const resultado = await db().collection(COLECAO).limit(10).get();
  return resultado.docs.map((d) => ({ ...d.data(), id: d.id }));
}

export async function obterCurriculo(id) {
  const documento = await db().collection(COLECAO).doc(String(id)).get();
  return documento.exists ? { ...documento.data(), id: documento.id } : null;
}

/** PDF do candidato direto do Gmail: { bytes, nome } ou null se o e-mail não tem PDF. */
export async function baixarPdfCurriculo(token, messageId) {
  const msg = await mensagem(token, messageId);
  const [pdf] = encontrarPdfs(msg.payload);
  if (!pdf) return null;

  const { data } = await anexo(token, messageId, pdf.attachmentId);

  return {
    bytes: decodificarBase64Url(data),
    nome: pdf.filename || `curriculo_${messageId}.pdf`,
  };
}
