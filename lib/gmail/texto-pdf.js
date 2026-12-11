import { extractText, getDocumentProxy } from "unpdf";

/** Texto de todas as páginas de um PDF (lança erro se não for um PDF válido). */
export async function extrairTextoPdf(bytes) {
  const documento = await getDocumentProxy(new Uint8Array(bytes));

  try {
    const { text } = await extractText(documento, { mergePages: true });
    return String(text ?? "").trim();
  } finally {
    await documento.loadingTask.destroy();
  }
}
