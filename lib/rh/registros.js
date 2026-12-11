import { db } from "../firebase.js";

/** Troca Timestamps do Firestore por texto ISO, em qualquer nível. */
function serializarValor(valor) {
  if (valor && typeof valor.toDate === "function") return valor.toDate().toISOString();
  if (Array.isArray(valor)) return valor.map(serializarValor);

  if (valor && typeof valor === "object") {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, serializarValor(v)]));
  }

  return valor;
}

export function serializarDocumento(id, dados) {
  return { ...serializarValor(dados ?? {}), id };
}

async function listar(colecao) {
  const resultado = await db().collection(colecao).get();
  return resultado.docs.map((d) => serializarDocumento(d.id, d.data()));
}

/** Respostas da entrevista de desligamento (coleção alimentada pelo formulário). */
export const listarDesligamentos = () => listar("desligamento");

export const listarContratacoes = () => listar("contratacoes");
