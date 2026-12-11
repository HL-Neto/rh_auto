import { adicionarVendedor, listarVendedores } from "@/lib/bonus/vendedores";
import { erroJson, falhaInterna } from "@/lib/http";

const TIPOS = ["interno", "online", "externo"];

/** GET /api/vendedores?nome=  (sem nome, ou "all": todos) */
export async function GET(request) {
  const nome = new URL(request.url).searchParams.get("nome")?.trim() || "all";

  try {
    return Response.json({ vendedores: await listarVendedores(nome) });
  } catch (erro) {
    return falhaInterna("Erro ao buscar vendedores", erro);
  }
}

/** POST /api/vendedores  { nome, tipo, meta, motos, pops, vendas_card, vendas_other } */
export async function POST(request) {
  const dados = await request.json().catch(() => null);
  const nome = String(dados?.nome ?? "").trim();
  const tipo = String(dados?.tipo ?? "").trim().toLowerCase();

  if (!nome) {
    return erroJson("Informe o nome do vendedor.", 400);
  }

  if (!TIPOS.includes(tipo)) {
    return erroJson("Tipo inválido. Use interno, online ou externo.", 400);
  }

  try {
    await adicionarVendedor({ ...dados, nome, tipo });
    return Response.json({ vendedores: await listarVendedores(nome) }, { status: 201 });
  } catch (erro) {
    return falhaInterna("Erro ao cadastrar vendedor", erro);
  }
}
