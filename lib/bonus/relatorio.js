import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { numero } from "./calculo.js";

// A4 paisagem, medidas em milímetros como no relatório antigo (fpdf2).
const LARGURA = 297;
const ALTURA = 210;
const PT = 72 / 25.4;
const MARGEM_CELULA = 1;
const LIMITE_LINHAS = 185;

const COLUNAS = [
  ["VENDEDOR", 75],
  ["TIPO", 35],
  ["META", 25],
  ["MOTOS", 30],
  ["CARTAO", 30],
  ["OUTRAS", 30],
  ["BONUS", 35],
];

const cor = (r, g, b) => rgb(r / 255, g / 255, b / 255);

const bonusDe = (v) => Number(v?.bonus) || 0;

/** Só quem tem bônus, em ordem alfabética (sem diferenciar maiúsculas). */
export function vendedoresDoRelatorio(vendedores) {
  return vendedores
    .filter((v) => bonusDe(v) !== 0)
    .sort((a, b) =>
      String(a.nome ?? "").localeCompare(String(b.nome ?? ""), "pt-BR", {
        sensitivity: "base",
      })
    );
}

export function formatarReais(valor) {
  return `R$ ${Number(valor || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function dataEmissao(agora) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .formatToParts(agora)
      .map((p) => [p.type, p.value])
  );

  return `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}`;
}

/** Desenha no estilo das células do fpdf: (x, y) é o canto superior esquerdo, em mm. */
function criarPincel(fontes) {
  let pagina;
  const caracteres = new Map();

  // As fontes padrão do PDF não têm todos os caracteres; troca os ausentes por "?".
  const seguro = (texto, fonte) => {
    if (!caracteres.has(fonte)) caracteres.set(fonte, new Set(fonte.getCharacterSet()));
    const conjunto = caracteres.get(fonte);
    return Array.from(String(texto), (c) => (conjunto.has(c.codePointAt(0)) ? c : "?")).join("");
  };

  return {
    usar(novaPagina) {
      pagina = novaPagina;
    },

    retangulo(x, y, w, h, { preenchimento, borda } = {}) {
      pagina.drawRectangle({
        x: x * PT,
        y: (ALTURA - y - h) * PT,
        width: w * PT,
        height: h * PT,
        color: preenchimento,
        borderColor: borda ? cor(0, 0, 0) : undefined,
        borderWidth: borda ? 0.2 * PT : 0,
      });
    },

    celula(x, y, w, h, texto, { tamanho, negrito = false, cor: corTexto, alinhar = "L" }) {
      const fonte = negrito ? fontes.negrito : fontes.normal;
      const conteudo = seguro(texto, fonte);
      const larguraTexto = fonte.widthOfTextAtSize(conteudo, tamanho) / PT;

      let tx = x + MARGEM_CELULA;
      if (alinhar === "C") tx = x + (w - larguraTexto) / 2;
      if (alinhar === "R") tx = x + w - MARGEM_CELULA - larguraTexto;

      // Mesma linha de base do fpdf: meio da célula + 0,3 × tamanho da fonte.
      const base = y + h / 2 + 0.3 * (tamanho / PT);

      pagina.drawText(conteudo, {
        x: tx * PT,
        y: (ALTURA - base) * PT,
        size: tamanho,
        font: fonte,
        color: corTexto,
      });
    },
  };
}

/** Relatório de bônus em PDF (mesmo layout do relatório gerado pelo sistema antigo). */
export async function gerarRelatorioPdf(vendedores, agora = new Date()) {
  const lista = vendedoresDoRelatorio(vendedores);
  const documento = await PDFDocument.create();
  documento.setTitle("Relatório de vendedores");

  const fontes = {
    normal: await documento.embedFont(StandardFonts.Helvetica),
    negrito: await documento.embedFont(StandardFonts.HelveticaBold),
  };
  const p = criarPincel(fontes);
  const novaPagina = () => p.usar(documento.addPage([LARGURA * PT, ALTURA * PT]));

  const branco = cor(255, 255, 255);

  const cabecalhoTabela = (y) => {
    let x = 15;
    for (const [titulo, largura] of COLUNAS) {
      p.retangulo(x, y, largura, 10, { preenchimento: cor(220, 30, 30) });
      p.celula(x, y, largura, 10, titulo, { tamanho: 9, negrito: true, cor: branco, alinhar: "C" });
      x += largura;
    }
    return y + 10;
  };

  novaPagina();

  // Faixa superior
  p.retangulo(0, 0, LARGURA, 32, { preenchimento: cor(20, 20, 20) });
  p.celula(15, 7, 0, 10, "MOTOMAR", { tamanho: 22, negrito: true, cor: branco });
  p.celula(15, 18, 0, 6, "GESTAO DE VENDEDORES", { tamanho: 10, cor: branco });
  p.celula(205, 12, 75, 6, `Emitido em: ${dataEmissao(agora)}`, {
    tamanho: 9,
    cor: branco,
    alinhar: "R",
  });

  // Título e totais
  p.celula(15, 43, 0, 10, "RELATORIO DE VENDEDORES", {
    tamanho: 18,
    negrito: true,
    cor: cor(30, 30, 30),
  });

  const totalMotos = lista.reduce((soma, v) => soma + numero(v.motos), 0);
  const totalBonus = lista.reduce((soma, v) => soma + bonusDe(v), 0);
  const cinza = cor(90, 90, 90);

  p.celula(15, 54, 80, 7, `Vendedores: ${lista.length}`, { tamanho: 10, cor: cinza });
  p.celula(95, 54, 80, 7, `Motos vendidas: ${totalMotos}`, { tamanho: 10, cor: cinza });
  p.celula(175, 54, 80, 7, `Bonus total: ${formatarReais(totalBonus)}`, { tamanho: 10, cor: cinza });

  let y = cabecalhoTabela(70);

  for (const vendedor of lista) {
    if (y > LIMITE_LINHAS) {
      novaPagina();
      y = cabecalhoTabela(20);
    }

    const fundo = Math.floor(y / 8) % 2 === 0 ? cor(248, 248, 248) : branco;
    const valores = [
      [String(vendedor.nome ?? "").slice(0, 40), "L", false],
      [String(vendedor.tipo ?? "").toUpperCase(), "C", false],
      [String(numero(vendedor.meta)), "C", false],
      [String(numero(vendedor.motos)), "C", false],
      [String(numero(vendedor.vendas_card)), "C", false],
      [String(numero(vendedor.vendas_other)), "C", false],
      [formatarReais(bonusDe(vendedor)), "C", true],
    ];

    let x = 15;
    valores.forEach(([texto, alinhar, negrito], i) => {
      const largura = COLUNAS[i][1];
      p.retangulo(x, y, largura, 8, { preenchimento: fundo, borda: true });
      p.celula(x, y, largura, 8, texto, { tamanho: 8, negrito, cor: cor(40, 40, 40), alinhar });
      x += largura;
    });

    y += 8;
  }

  // Rodapé
  p.celula(10, ALTURA - 15, LARGURA - 20, 5, "Motomar - Relatorio de vendedores", {
    tamanho: 8,
    cor: cor(120, 120, 120),
    alinhar: "C",
  });

  return documento.save();
}
