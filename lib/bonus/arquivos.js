/** Limite total de um envio de PDFs (a Vercel aceita corpos de até ~4,5 MB). */
export const LIMITE_BYTES = 4 * 1024 * 1024;

const semAcento = (texto) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Mesma classificação por nome de arquivo usada pelo sistema antigo. */
export function categoriaDoPdf(nome) {
  const n = semAcento(String(nome));

  if (n.includes("vendas de motos por equipes")) return "metas";
  if (n.includes("comissoes") && (n.includes("pagamento") || n.includes("pagar"))) {
    return "vendas";
  }

  return "outros";
}

const ehPdf = (arquivo) =>
  arquivo.name.toLowerCase().endsWith(".pdf") || arquivo.type === "application/pdf";

/**
 * Valida os arquivos de um formulário. Entradas vazias são ignoradas.
 * Retorna { ok: true, arquivos } ou { ok: false, status, mensagem }.
 */
export function validarArquivos(entradas) {
  const arquivos = entradas.filter(
    (item) => typeof item === "object" && item !== null && item.name && item.size > 0
  );

  if (!arquivos.length) {
    return { ok: false, status: 400, mensagem: "Selecione pelo menos um arquivo PDF." };
  }

  if (!arquivos.every(ehPdf)) {
    return { ok: false, status: 400, mensagem: "Selecione somente arquivos PDF." };
  }

  const total = arquivos.reduce((soma, arquivo) => soma + arquivo.size, 0);

  if (total > LIMITE_BYTES) {
    return {
      ok: false,
      status: 413,
      mensagem: "Os PDFs passam de 4 MB no total. Envie menos arquivos por vez.",
    };
  }

  return { ok: true, arquivos };
}
