import { db } from "../firebase.js";
import { calcularBonus, numero } from "./calculo.js";

const COLECAO = "vendedores";
const CAMPOS_NUMERICOS = ["meta", "motos", "pops", "vendas_card", "vendas_other"];

const vazio = (valor) => valor === null || valor === undefined || valor === "";

/** Documento de um vendedor novo, com o bônus já calculado. */
export function novoVendedor({ nome, tipo, ...valores }) {
  const dados = { nome: String(nome), tipo: String(tipo) };

  for (const campo of CAMPOS_NUMERICOS) {
    dados[campo] = numero(valores[campo]);
  }

  dados.bonus = calcularBonus(dados);
  return dados;
}

/**
 * Campos a atualizar num vendedor existente: só os informados
 * (vazios e nulos são ignorados) e o bônus recalculado sobre o
 * registro atual com as mudanças aplicadas.
 */
export function aplicarMudancas(atual, mudancas) {
  const dados = {};

  for (const campo of ["nome", "tipo"]) {
    if (!vazio(mudancas[campo])) dados[campo] = String(mudancas[campo]);
  }

  for (const campo of CAMPOS_NUMERICOS) {
    if (!vazio(mudancas[campo])) dados[campo] = numero(mudancas[campo]);
  }

  dados.bonus = calcularBonus({ ...atual, ...dados });
  return dados;
}

function comId(documento) {
  return { ...documento.data(), id: documento.id };
}

/** Todos os vendedores ("all") ou os que têm exatamente esse nome. */
export async function listarVendedores(nome = "all") {
  const colecao = db().collection(COLECAO);
  const consulta = nome === "all" ? colecao : colecao.where("nome", "==", nome);
  const resultado = await consulta.get();

  return resultado.docs.map(comId);
}

export async function adicionarVendedor(valores) {
  const referencia = await db().collection(COLECAO).add(novoVendedor(valores));
  return referencia.id;
}

/** Atualiza todos os vendedores com esse nome. Retorna quantos mudaram. */
export async function editarVendedor(nome, mudancas) {
  const resultado = await db().collection(COLECAO).where("nome", "==", nome).get();

  await Promise.all(
    resultado.docs.map((documento) =>
      documento.ref.update(aplicarMudancas(documento.data(), mudancas))
    )
  );

  return resultado.size;
}

/** Exclui todos os vendedores com esse nome. Retorna quantos saíram. */
export async function excluirVendedor(nome) {
  const resultado = await db().collection(COLECAO).where("nome", "==", nome).get();

  await Promise.all(resultado.docs.map((documento) => documento.ref.delete()));

  return resultado.size;
}
