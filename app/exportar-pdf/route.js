import { gerarRelatorioPdf } from "@/lib/bonus/relatorio";
import { listarVendedores } from "@/lib/bonus/vendedores";
import { falhaInterna } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const pdf = await gerarRelatorioPdf(await listarVendedores("all"));

    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="relatorio_vendedores.pdf"',
      },
    });
  } catch (erro) {
    return falhaInterna("Erro ao gerar o relatório em PDF", erro);
  }
}
