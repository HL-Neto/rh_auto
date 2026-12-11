import { listarCurriculos } from "@/lib/gmail/curriculos";
import { falhaInterna } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /buscar-curriculos — lista os currículos importados. */
export async function GET() {
  try {
    return Response.json((await listarCurriculos()) ?? []);
  } catch (erro) {
    return falhaInterna("Erro ao buscar currículos", erro);
  }
}
