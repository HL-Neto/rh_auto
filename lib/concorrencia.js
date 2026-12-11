/** Como Promise.all(itens.map(fn)), mas com no máximo `limite` tarefas ao mesmo tempo. */
export async function mapearComLimite(itens, limite, fn) {
  const resultados = new Array(itens.length);
  let proximo = 0;

  const trabalhador = async () => {
    while (proximo < itens.length) {
      const indice = proximo++;
      resultados[indice] = await fn(itens[indice], indice);
    }
  };

  await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, trabalhador));
  return resultados;
}
