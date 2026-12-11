// Funções puras da tela de currículos (portadas do script de FRONT/curriculo.html).

const TITULOS = [
  { chave: "EMAIL DO CANDIDATO", titulo: "E-mail do candidato" },
  { chave: "EXPERIENCIAS RELEVANTES", titulo: "Experiências relevantes" },
  { chave: "PONTOS POSITIVOS", titulo: "Pontos positivos" },
  { chave: "PONTOS DE ATENCAO", titulo: "Pontos de atenção" },
  { chave: "CNH A/B", titulo: "CNH A/B" },
  { chave: "COMPATIBILIDADE", titulo: "Compatibilidade com a vaga" },
  { chave: "JUSTIFICATIVA", titulo: "Justificativa da avaliação" },
  { chave: "PROXIMA ETAPA", titulo: "Próxima etapa recomendada" },
];

export function normalizarTitulo(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9/ ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const casaTitulo = (normalizado, chave) => normalizado === chave || normalizado.startsWith(`${chave} `);

/** Divide o texto da IA em seções { titulo, chave, conteudo: string[] }. */
export function separarAnalise(texto) {
  const secoes = [];
  let secaoAtual = null;

  for (const linhaOriginal of String(texto).split(/\r?\n/)) {
    const linha = linhaOriginal.trim();
    if (!linha) continue;

    const limpa = linha.replace(/^#{1,6}\s*/, "").replace(/^\*\*/, "").replace(/\*\*$/, "").trim();
    const normalizada = normalizarTitulo(limpa.replace(/:$/, ""));
    const encontrada = TITULOS.find((item) => casaTitulo(normalizada, item.chave));

    if (encontrada) {
      let restante = limpa
        .replace(/^#{1,6}\s*/, "")
        .replace(/\*\*/g, "")
        .replace(/^\s*[-•]\s*/, "")
        .trim();

      const posicaoDoisPontos = restante.indexOf(":");

      if (posicaoDoisPontos !== -1 && casaTitulo(normalizarTitulo(restante.slice(0, posicaoDoisPontos)), encontrada.chave)) {
        restante = restante.slice(posicaoDoisPontos + 1).trim();
      }

      secaoAtual = { titulo: encontrada.titulo, chave: encontrada.chave, conteudo: restante ? [restante] : [] };
      secoes.push(secaoAtual);
    } else if (secaoAtual) {
      secaoAtual.conteudo.push(linha);
    } else {
      secaoAtual = { titulo: "Resumo da análise", chave: "RESUMO", conteudo: [linha] };
      secoes.push(secaoAtual);
    }
  }

  return secoes;
}

/** Pontuação de compatibilidade (0–100) citada na análise, ou null. */
export function getScore(texto) {
  const match = normalizarTitulo(texto).match(
    /COMPATIBILIDADE(?: COM A VAGA)?\s*:?\s*(\d{1,3})\s*(?:\/\s*100|%)?/
  );

  if (!match) return null;

  const score = Number(match[1]);
  return score >= 0 && score <= 100 ? score : null;
}

/** Item da lista de currículos no formato que a tela usa: { id, remetente }. */
export function normalizarCurriculo(item) {
  const dados = item?.conteudo || item?.dados || item || {};
  const id = item?.id ?? item?.doc_id ?? item?.candidato_id ?? dados?.id ?? "";
  const remetente =
    dados?.remetente ?? item?.remetente ?? dados?.email ?? item?.email ?? "Remetente não informado";

  return { id: String(id), remetente: String(remetente) };
}
