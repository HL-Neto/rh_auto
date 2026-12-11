"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import Sidebar from "@/components/Sidebar";
import { getScore, normalizarCurriculo, separarAnalise } from "@/lib/curriculo/analise";

const LOGIN = "/login-google?next=/curriculo";

async function lerResposta(resposta) {
  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok || dados.success === false) {
    throw new Error(dados.message || dados.erro || dados.error || `Erro HTTP ${resposta.status}`);
  }

  return dados;
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

async function lerListaCurriculos() {
  const dados = await lerResposta(await fetch("/buscar-curriculos", { headers: { Accept: "application/json" } }));
  const lista = Array.isArray(dados) ? dados : dados.curriculos ?? dados.resultado ?? dados.data;

  if (!Array.isArray(lista)) {
    throw new Error("A API não retornou uma lista de currículos.");
  }

  return lista.map(normalizarCurriculo);
}

function Spinner({ texto }) {
  return (
    <>
      <span className="spinner"></span> {texto}
    </>
  );
}

function nomeDoArquivo(resposta, id) {
  const disposicao = resposta.headers.get("Content-Disposition") || "";
  const codificado = disposicao.match(/filename\*=UTF-8''([^;]+)/i);
  const simples = disposicao.match(/filename="?([^";]+)"?/i);
  if (codificado) return decodeURIComponent(codificado[1]);
  return simples ? simples[1] : `curriculo_${id}.pdf`;
}

function SecoesDaAnalise({ item }) {
  const secoes = separarAnalise(item.content);

  if (!secoes.length) {
    return (
      <section className="analise-secao largura-total">
        <h3>Análise</h3>
        <p>{item.content || "Nenhum conteúdo foi retornado."}</p>
      </section>
    );
  }

  return secoes.map((dados, i) => {
    const classes = ["analise-secao"];
    if (dados.chave === "COMPATIBILIDADE") classes.push("destaque");
    if (["JUSTIFICATIVA", "PROXIMA ETAPA", "RESUMO"].includes(dados.chave)) classes.push("largura-total");

    return (
      <section key={`${dados.chave}-${i}`} className={classes.join(" ")}>
        <h3>{dados.titulo}</h3>
        <p>{dados.conteudo.join("\n").trim() || "Não informado."}</p>
      </section>
    );
  });
}

export default function CurriculoApp({ usuario }) {
  const [curriculos, setCurriculos] = useState(null);
  const [estadoLista, setEstadoLista] = useState({ carregando: true, erro: "" });
  const [quantidade, setQuantidade] = useState("1");
  const [importando, setImportando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [analisando, setAnalisando] = useState(() => new Set());
  const [baixando, setBaixando] = useState(() => new Set());
  const [historico, setHistorico] = useState([]);
  const [analiseAberta, setAnaliseAberta] = useState(null);
  const secaoAnaliseRef = useRef(null);

  const mostrarAviso = (mensagem, tipo = "info") => setAviso({ mensagem, tipo });
  const marcar = (setter, id, ligado) =>
    setter((atual) => {
      const novo = new Set(atual);
      if (ligado) novo.add(id);
      else novo.delete(id);
      return novo;
    });

  const carregarCurriculos = useCallback(async () => {
    setEstadoLista({ carregando: true, erro: "" });

    try {
      setCurriculos(await lerListaCurriculos());
      setEstadoLista({ carregando: false, erro: "" });
    } catch (erro) {
      setEstadoLista({ carregando: false, erro: erro.message });
    }
  }, []);

  // Carga inicial: a lista já começa em "carregando", e o resultado só é
  // aplicado se a tela ainda estiver montada.
  useEffect(() => {
    let ativo = true;

    lerListaCurriculos().then(
      (lista) => {
        if (!ativo) return;
        setCurriculos(lista);
        setEstadoLista({ carregando: false, erro: "" });
      },
      (erro) => {
        if (ativo) setEstadoLista({ carregando: false, erro: erro.message });
      },
    );

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (analiseAberta) secaoAnaliseRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [analiseAberta]);

  async function importar() {
    const n = Number(quantidade);

    if (!Number.isInteger(n) || n < 1 || n > 500) {
      mostrarAviso("Informe uma quantidade entre 1 e 500.", "error");
      return;
    }

    setImportando(true);
    mostrarAviso(`Consultando até ${n} e-mails do Gmail...`, "info");

    try {
      const resposta = await fetch(`/push?quant_curriculo=${encodeURIComponent(n)}`, {
        method: "POST",
        headers: { Accept: "application/json" },
      });

      if (resposta.status === 401) {
        window.location.href = LOGIN;
        return;
      }

      const dados = await lerResposta(resposta);
      await carregarCurriculos();
      mostrarAviso(dados.message || "Importação concluída. A lista foi atualizada.", "success");
    } catch (erro) {
      mostrarAviso(`Falha ao importar currículos: ${erro.message}`, "error");
    } finally {
      setImportando(false);
    }
  }

  async function baixarPdf(id) {
    marcar(setBaixando, id, true);

    try {
      const resposta = await fetch(`/curriculo/${encodeURIComponent(id)}/pdf`);

      if (resposta.status === 401) {
        window.location.href = LOGIN;
        return;
      }

      if (!resposta.ok) {
        const dados = await resposta.json().catch(() => ({}));
        throw new Error(dados.message || `Erro HTTP ${resposta.status}`);
      }

      const url = URL.createObjectURL(await resposta.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = nomeDoArquivo(resposta, id);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (erro) {
      mostrarAviso(`Não foi possível baixar o PDF: ${erro.message}`, "error");
    } finally {
      marcar(setBaixando, id, false);
    }
  }

  async function analisar(curriculo) {
    marcar(setAnalisando, curriculo.id, true);
    mostrarAviso("A IA está analisando o currículo selecionado...", "info");

    try {
      const dados = await lerResposta(
        await fetch("/analise", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ curriculo_id: curriculo.id }),
        })
      );
      const resultado = dados.resultado || dados;

      if (resultado.erro) throw new Error(resultado.erro);

      const texto = resultado.analise ?? resultado.content ?? resultado.resposta ?? resultado.text ?? "";

      if (typeof texto !== "string" || !texto.trim()) {
        throw new Error("A API não retornou o texto da análise.");
      }

      const item = { id: curriculo.id, nome: resultado.remetente || curriculo.remetente || "Candidato", content: texto };

      setHistorico((atual) => [item, ...atual.filter((h) => h.id !== item.id)]);
      setAnaliseAberta(item);
      mostrarAviso("Análise concluída com sucesso.", "success");
    } catch (erro) {
      console.error("Erro na análise do currículo:", erro);
      mostrarAviso(`Falha ao analisar o currículo: ${erro.message}`, "error");
    } finally {
      marcar(setAnalisando, curriculo.id, false);
    }
  }

  const analisados = new Set(historico.map((h) => h.id));
  const scores = historico.map((h) => getScore(h.content)).filter((s) => s !== null);
  const media = scores.length ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%` : "—";

  let badge = "Carregando...";
  if (!estadoLista.carregando) {
    badge = estadoLista.erro ? "Erro ao carregar" : plural(curriculos?.length ?? 0, "currículo", "currículos");
  }

  function corpoDaTabela() {
    if (estadoLista.carregando) {
      return (
        <tr>
          <td colSpan={2} className="table-loading">
            {curriculos ? "Buscando currículos no banco de dados..." : "Carregando currículos..."}
          </td>
        </tr>
      );
    }

    if (estadoLista.erro || !curriculos.length) {
      return (
        <tr>
          <td colSpan={2} className="table-empty">
            {estadoLista.erro
              ? `Erro ao carregar currículos: ${estadoLista.erro}`
              : "Nenhum currículo cadastrado no banco de dados."}
          </td>
        </tr>
      );
    }

    return curriculos.map((curriculo, i) => {
      const remetente = curriculo.remetente.trim();
      const semId = !curriculo.id;
      let status = "Ainda não analisado";
      if (semId) status = "ID não disponível";
      else if (analisados.has(curriculo.id)) status = "✓ Análise concluída";

      return (
        <tr key={curriculo.id || `sem-id-${i}`}>
          <td>
            <div className="remetente-cell">
              <span className="remetente-avatar">{remetente ? remetente.charAt(0).toUpperCase() : "?"}</span>
              <span className="remetente-nome">{remetente}</span>
            </div>
          </td>
          <td>
            <div className="acoes-curriculo">
              <button
                type="button"
                className="btn-analisar"
                disabled={semId || analisando.has(curriculo.id)}
                title={semId ? "A API precisa retornar o ID do documento." : undefined}
                onClick={() => analisar(curriculo)}
              >
                {analisando.has(curriculo.id) ? <Spinner texto="Analisando..." /> : "✦ Analisar currículo"}
              </button>
              <button
                type="button"
                className="btn-baixar"
                disabled={semId || baixando.has(curriculo.id)}
                onClick={() => baixarPdf(curriculo.id)}
              >
                {baixando.has(curriculo.id) ? "Baixando..." : "↓ Baixar PDF"}
              </button>
            </div>
            <span className="status-analise">{status}</span>
          </td>
        </tr>
      );
    });
  }

  return (
    <>
      <Sidebar
        ativo="curriculo"
        rodape={
          <div className="system-status">
            <span className="status-dot"></span>
            Sistema conectado
          </div>
        }
      />

      <main className="main">
        <div className="container">
          <header className="page-head">
            <div>
              <div className="breadcrumb">
                <a href="/">Bônus</a>
                <span>/</span>
                Currículos
              </div>

              <h1>
                Triagem de <span>currículos</span>
              </h1>

              <p>
                Importe currículos recebidos pelo Gmail, acompanhe os candidatos cadastrados e analise cada um
                individualmente com inteligência artificial.
              </p>
            </div>

            <div className="user-chip" title="Conta do Google usada para ler os e-mails">
              {usuario.foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={usuario.foto} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span className="user-chip-inicial">{(usuario.email || "?")[0].toUpperCase()}</span>
              )}
              <span className="user-chip-info">
                <strong>{usuario.nome || usuario.email}</strong>
                <small>{usuario.email}</small>
              </span>
              <a href="/logout-google" className="user-chip-sair">
                Trocar conta
              </a>
            </div>
          </header>

          <div className="livery" aria-hidden="true"></div>

          <section className="stats" aria-label="Resumo da sessão">
            <article className="stat-card">
              <div className="stat-icon">↥</div>
              <div className="stat-info">
                <span>Currículos cadastrados</span>
                <strong>{curriculos && !estadoLista.erro ? curriculos.length : "—"}</strong>
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-icon">✦</div>
              <div className="stat-info">
                <span>Análises realizadas nesta sessão</span>
                <strong>{historico.length}</strong>
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-icon">✓</div>
              <div className="stat-info">
                <span>Compatibilidade média</span>
                <strong>{media}</strong>
              </div>
            </article>
          </section>

          <section className="section" id="operacoes">
            <div className="section-header">
              <div>
                <h2 className="section-title">Importação de currículos</h2>
                <p className="section-description">
                  Busque novos currículos no Gmail. A análise é realizada individualmente na tabela abaixo.
                </p>
              </div>
            </div>
          </section>

          <div className="operations-grid">
            <article className="operation-card">
              <div className="operation-icon">↥</div>
              <span className="operation-tag">Importação</span>
              <h3>Importar currículos do Gmail</h3>
              <p>Consulte os e-mails e importe os currículos encontrados para o sistema de RH.</p>

              <label htmlFor="quantCurriculo">Quantidade de e-mails para consultar</label>
              <input
                type="number"
                id="quantCurriculo"
                min="1"
                max="500"
                required
                value={quantidade}
                onChange={(e) => setQuantidade(e.target.value)}
              />

              <button className="btn btn-primary" type="button" disabled={importando} onClick={importar}>
                {importando ? <Spinner texto="Processando..." /> : "↥ Importar do Gmail"}
              </button>
            </article>
          </div>

          <div className={`notice${aviso ? ` ${aviso.tipo}` : ""}`} role="status" aria-live="polite" hidden={!aviso}>
            {aviso?.mensagem}
          </div>

          <section className="curriculos-container" id="lista-curriculos">
            <div className="curriculos-header">
              <div className="curriculos-heading">
                <div className="curriculos-heading-icon">☷</div>
                <div>
                  <h2>Currículos cadastrados</h2>
                  <p>Analise cada candidato individualmente.</p>
                </div>
              </div>

              <div className="table-actions">
                <span className="total-badge">{badge}</span>
                <button className="btn-refresh" type="button" disabled={estadoLista.carregando} onClick={carregarCurriculos}>
                  ↻ Atualizar
                </button>
              </div>
            </div>

            <div className="tabela-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Remetente do currículo</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>{corpoDaTabela()}</tbody>
              </table>
            </div>
          </section>

          <section ref={secaoAnaliseRef} className="resultado-analise" aria-live="polite" hidden={!analiseAberta}>
            <div className="analise-header">
              <h2>Análise do currículo</h2>
              <button type="button" className="btn-fechar" onClick={() => setAnaliseAberta(null)}>
                Fechar
              </button>
            </div>

            <p className="analise-subtitulo">
              {analiseAberta ? `${analiseAberta.nome || "Candidato"} · Análise individual por IA` : ""}
            </p>

            <div className="analise-grid">{analiseAberta && <SecoesDaAnalise item={analiseAberta} />}</div>
          </section>

          <section className="results-card" id="resultados">
            <div className="results-header">
              <div>
                <h3>Histórico de análises</h3>
                <p>
                  {historico.length
                    ? "Currículos analisados individualmente nesta sessão."
                    : "Nenhum currículo analisado nesta sessão."}
                </p>
              </div>
              <span className="counter">{plural(historico.length, "resultado", "resultados")}</span>
            </div>

            <div className="empty-state" hidden={historico.length > 0}>
              <strong>Nenhuma análise realizada</strong>
              <p>Clique em &quot;Analisar currículo&quot; na linha de um candidato para visualizar a avaliação da IA.</p>
            </div>

            <div className="results-list">
              {historico.map((item) => (
                <article key={item.id} className="result-item">
                  <h4>{item.nome || "Análise de currículo"}</h4>
                  <p>ID do currículo: {item.id}</p>
                  <p>{item.content.length > 180 ? `${item.content.slice(0, 180)}...` : item.content}</p>
                  <button type="button" className="btn btn-outline" onClick={() => setAnaliseAberta(item)}>
                    Ver análise
                  </button>
                </article>
              ))}
            </div>
          </section>

          <footer className="footer">
            <span>Motomar — Gestão de Recursos Humanos</span>
            <span>Triagem de currículos</span>
          </footer>
        </div>
      </main>
    </>
  );
}
