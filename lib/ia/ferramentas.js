import { tool } from "ai";
import { z } from "zod";

import {
  adicionarVendedor,
  editarVendedor,
  excluirVendedor,
  listarVendedores,
} from "../bonus/vendedores.js";

const tipo = z.enum(["interno", "online", "externo"]);
const inteiro = z.number().int();

/**
 * Ferramentas que os agentes usam para mexer na coleção "vendedores".
 * Os nomes são os mesmos do sistema antigo, porque os prompts os citam.
 */
export function ferramentasVendedores({ excluir = false } = {}) {
  const ferramentas = {
    add_UserTool: tool({
      description: "Adiciona um novo vendedor ao banco de dados.",
      inputSchema: z.object({
        nome: z.string(),
        tipo,
        meta: inteiro,
        motos: inteiro,
        pops: inteiro,
        vendas_card: inteiro,
        vendas_other: inteiro,
      }),
      execute: async (dados) => ({ id: await adicionarVendedor(dados) }),
    }),

    get_userTool: tool({
      description: "Busca todos os vendedores dentro do banco de dados.",
      inputSchema: z.object({}),
      execute: async () => listarVendedores("all"),
    }),

    edit_Usertool: tool({
      description:
        "Edita um vendedor dentro do banco de dados, procurando pelo nome exato. " +
        "Informe só os campos que mudaram; o bônus é recalculado automaticamente.",
      inputSchema: z.object({
        nome: z.string(),
        tipo: tipo.optional(),
        meta: inteiro.optional(),
        motos: inteiro.optional(),
        pops: inteiro.optional(),
        vendas_card: inteiro.optional(),
        vendas_other: inteiro.optional(),
      }),
      execute: async ({ nome, ...mudancas }) => ({
        atualizados: await editarVendedor(nome, mudancas),
      }),
    }),
  };

  if (excluir) {
    ferramentas.delete_Usertool = tool({
      description: "Deleta um vendedor dentro do banco de dados, pelo nome exato.",
      inputSchema: z.object({ nome: z.string() }),
      execute: async ({ nome }) => ({ excluidos: await excluirVendedor(nome) }),
    });
  }

  return ferramentas;
}
