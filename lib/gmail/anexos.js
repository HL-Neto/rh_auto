// Palavras do assunto que indicam um e-mail com currículo (lista do sistema antigo).
export const ASSUNTOS_CURRICULO = [
  "currículo", "curriculo", "cv", "c.v.", "resume", "resumé", "curriculum",
  "curriculum vitae", "envio de currículo", "envio do currículo",
  "enviando currículo", "envio de cv", "envio do cv",
  "currículo profissional", "curriculo profissional", "currículo atualizado",
  "curriculo atualizado", "candidatura", "candidatura à vaga",
  "candidatura a vaga", "candidatura para vaga", "candidatura espontânea",
  "vaga", "vaga de emprego", "vaga de trabalho", "oportunidade",
  "oportunidade de emprego", "oportunidade profissional",
  "processo seletivo", "processo de seleção", "candidato",
  "perfil profissional", "apresentação profissional", "interesse na vaga",
  "interesse profissional", "vendedor externo", "supervisor externo",
  "vendedor online", "auxiliar administrativo", "assistente de rh",
  "analista de ti", "jovem aprendiz", "operador de caixa", "montador",
  "auxiliar mecânico", "auxiliar serviços gerais",
  "auxiliar de serviços gerais", "assistente de administrativo",
  "assistente administrativo", "auxiliar administrativo credere",
  "assistente administrativo emplacamento",
  "assistente administrativo consorcio",
  "assistente administrativo consórcio", "vendedora", "vendedora show room",
  "vendedora showroom", "show room", "showroom", "assistente de faturamento",
  "jovem aprendiz faturamento", "jovem aprendiz pós vendas",
  "jovem aprendiz pós-vendas", "estagiário de arquivologia",
  "estagiária contábil", "estagiario de arquivologia", "estagiaria contabil",
  "estagiária de adm pessoal", "estagiario de adm pessoal",
  "estagiário de adm pessoal", "garantista", "gerente de pós vendas",
  "gerente de pós-vendas", "motorista",
];

export function ehAssuntoDeCurriculo(assunto) {
  const texto = String(assunto ?? "").toLowerCase();
  return Boolean(texto) && ASSUNTOS_CURRICULO.some((palavra) => texto.includes(palavra.toLowerCase()));
}

/** Valor de um cabeçalho do e-mail (From, Subject...), sem diferenciar maiúsculas. */
export function cabecalho(headers, nome) {
  const alvo = nome.toLowerCase();
  return (headers ?? []).find((h) => String(h.name).toLowerCase() === alvo)?.value ?? "";
}

const ehPdf = (parte) =>
  String(parte.filename ?? "").toLowerCase().endsWith(".pdf") ||
  String(parte.mimeType ?? "").toLowerCase() === "application/pdf";

/**
 * Anexos PDF da mensagem, em ordem de busca em largura
 * (imagens de assinatura e outros anexos ficam de fora).
 */
export function encontrarPdfs(payload) {
  const pdfs = [];
  const pendentes = payload ? [payload] : [];

  while (pendentes.length) {
    const parte = pendentes.shift();
    const attachmentId = parte.body?.attachmentId;

    if (attachmentId && ehPdf(parte)) {
      pdfs.push({ attachmentId, filename: parte.filename ?? "" });
    }

    pendentes.push(...(parte.parts ?? []));
  }

  return pdfs;
}

/** O Gmail devolve anexos em base64 url-safe. */
export function decodificarBase64Url(texto) {
  return new Uint8Array(Buffer.from(String(texto ?? ""), "base64url"));
}
