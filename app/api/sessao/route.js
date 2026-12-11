import { obterSessao, usuarioDaSessao } from "@/lib/google/sessao";
import { erroJson } from "@/lib/http";

/** GET /api/sessao → { usuario } ou 401 quando não há login com o Google. */
export async function GET() {
  const usuario = usuarioDaSessao(await obterSessao());

  if (!usuario) {
    return erroJson("Entre com sua conta do Google.", 401, { login_required: true });
  }

  return Response.json({ usuario });
}
