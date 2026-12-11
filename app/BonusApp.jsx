"use client";

import { useEffect, useRef, useState } from "react";

import LoadingOverlay from "@/components/LoadingOverlay";
import Sidebar from "@/components/Sidebar";
import Toasts, { useToasts } from "@/components/Toasts";

const LIMITE_BYTES = 4 * 1024 * 1024;

const EXEMPLOS = [
  "Quais vendedores não bateram a meta?",
  "Alterar meta do vendedor :   para :",
  "Adicionar o vendedor :  meta :  motos : pops : vendas no cartão : pops : outros :",
];

async function lerJson(resposta) {
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error(dados.message || `O servidor respondeu com o status ${resposta.status}.`);
  }
  return dados;
}

const buscarVendedores = async (nome) =>
  (await lerJson(await fetch(`/api/vendedores?nome=${encodeURIComponent(nome)}`))).vendedores;

export default function BonusApp() {
  const [vendedores, setVendedores] = useState([]);
  const [resultado, setResultado] = useState("");
  const [comando, setComando] = useState("");
  const [busca, setBusca] = useState("");
  const [arquivos, setArquivos] = useState([]);
  const [carregando, setCarregando] = useState(null);
  const [toasts, mostrarToast] = useToasts();
  const comandoRef = useRef(null);
  const arquivosRef = useRef(null);

  // Depois do cadastro, a tela abre mostrando o vendedor cadastrado (/?nome=...).
  useEffect(() => {
    const nome = new URLSearchParams(window.location.search).get("nome");
    if (!nome) return;

    buscarVendedores(nome)
      .then(setVendedores)
      .catch((erro) => mostrarToast("error", "Erro ao buscar vendedores", erro.message));
  }, [mostrarToast]);

  // Destaca o item do menu da seção visível.
  useEffect(() => {
    const aoRolar = () => {
      let atual = "";
      document.querySelectorAll(".section").forEach((secao) => {
        if (window.scrollY >= secao.offsetTop - 140) atual = secao.id;
      });
      document.querySelectorAll('.menu a[href^="#"]').forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${atual}`);
      });
    };

    // Navegação suave pelos links de âncora do menu.
    const aoClicar = (evento) => {
      const link = evento.target.closest?.('.menu a[href^="#"]');
      const alvo = link && document.querySelector(link.getAttribute("href"));
      if (!alvo) return;
      evento.preventDefault();
      alvo.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    window.addEventListener("scroll", aoRolar);
    document.addEventListener("click", aoClicar);
    return () => {
      window.removeEventListener("scroll", aoRolar);
      document.removeEventListener("click", aoClicar);
    };
  }, []);

  async function executar(estadoCarregando, acao, tituloErro) {
    setCarregando(estadoCarregando);
    try {
      await acao();
    } catch (erro) {
      console.error(tituloErro, erro);
      mostrarToast("error", tituloErro, erro.message);
    } finally {
      setCarregando(null);
    }
  }

  function usarExemplo(texto) {
    setComando(texto);
    comandoRef.current?.focus();
  }

  function enviarComando(evento) {
    evento.preventDefault();

    executar(
      {
        titulo: "Executando comando",
        mensagem: "A inteligência artificial está processando sua solicitação.",
      },
      async () => {
        const dados = await lerJson(
          await fetch("/api/comando", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ comando }),
          })
        );
        setResultado(dados.resultado);
        setVendedores(dados.vendedores);
      },
      "Erro ao executar o comando"
    );
  }

  function processarPdfs() {
    if (!arquivos.length) {
      mostrarToast("error", "Nenhum PDF selecionado", "Selecione pelo menos um arquivo PDF antes de processar.");
      return;
    }

    if (arquivos.some((a) => !a.name.toLowerCase().endsWith(".pdf") && a.type !== "application/pdf")) {
      mostrarToast("error", "Arquivo inválido", "Selecione somente arquivos PDF.");
      return;
    }

    if (arquivos.reduce((soma, a) => soma + a.size, 0) > LIMITE_BYTES) {
      mostrarToast("error", "Arquivos muito grandes", "Os PDFs passam de 4 MB no total. Envie menos arquivos por vez.");
      return;
    }

    const formulario = new FormData();
    arquivos.forEach((arquivo) => formulario.append("arquivos", arquivo));

    executar(
      {
        titulo: "Processando PDFs",
        mensagem: `A IA está lendo ${arquivos.length} relatório(s) e atualizando os dados.`,
      },
      async () => {
        const dados = await lerJson(await fetch("/api/processar-pdfs", { method: "POST", body: formulario }));
        setVendedores(dados.vendedores);
        setArquivos([]);
        if (arquivosRef.current) arquivosRef.current.value = "";
        mostrarToast("success", "PDFs processados com sucesso!", `${arquivos.length} arquivo(s) analisado(s) pela IA.`);
      },
      "Erro ao processar os PDFs"
    );
  }

  function exportar() {
    setCarregando({
      titulo: "Gerando relatório",
      mensagem: "Aguarde enquanto preparamos o PDF para exportação.",
    });
    // O navegador não avisa quando o download termina.
    setTimeout(() => setCarregando(null), 1800);
  }

  function buscar(evento) {
    evento.preventDefault();

    executar(
      { titulo: "Buscando vendedores", mensagem: "Aguarde enquanto consultamos os dados." },
      async () => setVendedores(await buscarVendedores(busca.trim())),
      "Erro ao buscar vendedores"
    );
  }

  const ocupado = Boolean(carregando);

  return (
    <>
      <LoadingOverlay estado={carregando} />
      <Toasts toasts={toasts} />

      <Sidebar
        ativo="bonus"
        hrefs={{ bonus: "#dashboard" }}
        rodape={
          <>
            <span className="sidebar-dot"></span>
            Sistema interno Motomar
          </>
        }
      />

      <main className="main">
        <div className="container">
          {/* CABEÇALHO + INDICADORES */}
          <section className="section" id="dashboard">
            <div className="page-head">
              <div>
                <h1>
                  Bônus de <span>vendedores</span>
                </h1>
                <p>
                  Gerencie vendedores, metas, vendas e bonificações em um único ambiente, com
                  processamento automático por IA.
                </p>
              </div>

              <div className="status-chip">
                <span className="dot"></span>
                Sistema operacional
              </div>
            </div>

            <div className="livery" aria-hidden="true"></div>

            <div className="stats">
              <div className="stat-card">
                <div className="stat-icon">US</div>
                <div className="stat-info">
                  <strong>{vendedores.length}</strong>
                  <span>Vendedores cadastrados</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">IA</div>
                <div className="stat-info">
                  <strong>Ativo</strong>
                  <span>Processamento inteligente</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">PDF</div>
                <div className="stat-info">
                  <strong>PDF</strong>
                  <span>Relatórios de bonificação</span>
                </div>
              </div>
            </div>
          </section>

          {/* ASSISTENTE IA + DOCUMENTOS */}
          <div className="deck">
            <section className="section" id="ia">
              <div className="ai-card">
                <div className="ai-card-header">
                  <div className="ai-icon">✦</div>
                  <div>
                    <h3>Assistente de operações</h3>
                    <span>Consulte e gerencie vendedores em linguagem natural</span>
                  </div>
                </div>

                <div className="command-examples">
                  {EXEMPLOS.map((exemplo) => (
                    <button key={exemplo} type="button" className="command-example" onClick={() => usarExemplo(exemplo)}>
                      {exemplo}
                    </button>
                  ))}
                </div>

                <form onSubmit={enviarComando}>
                  <textarea
                    ref={comandoRef}
                    name="comando"
                    className="command-input"
                    placeholder="Digite um comando para a IA..."
                    required
                    value={comando}
                    onChange={(e) => setComando(e.target.value)}
                  ></textarea>

                  <div className="ai-footer">
                    <div className="ai-status">
                      <span className="status-dot"></span>
                      Assistente conectado
                    </div>

                    <button type="submit" className="ai-command-button" disabled={ocupado}>
                      Executar comando
                    </button>
                  </div>
                </form>

                {resultado && (
                  <div className="ai-result">
                    <div className="ai-result-header">
                      <div className="ai-result-icon">✦</div>
                      <div>
                        <strong>Resposta da IA</strong>
                        <span>Resultado do comando</span>
                      </div>
                    </div>

                    <div className="ai-result-content">{resultado}</div>
                  </div>
                )}
              </div>
            </section>

            <div className="rail">
              <section className="section" id="documentos">
                <div className="documents-card">
                  <div className="card-kicker">Documentos</div>
                  <p className="card-sub">Selecione um ou vários relatórios PDF para processar.</p>

                  <div className="upload-form">
                    <input
                      ref={arquivosRef}
                      type="file"
                      name="arquivos"
                      accept=".pdf,application/pdf"
                      multiple
                      onChange={(e) => setArquivos(Array.from(e.target.files ?? []))}
                    />
                  </div>

                  <div className="selected-files">
                    {arquivos.length
                      ? `${arquivos.length} PDF(s) selecionado(s): ${arquivos.map((a) => a.name).join(", ")}`
                      : "Nenhum arquivo selecionado."}
                  </div>
                </div>
              </section>

              <section className="section" id="processamento">
                <div className="process-card">
                  <div className="process-icon">PDF</div>
                  <div className="card-kicker">Processamento de dados</div>
                  <p>
                    A IA analisa os relatórios PDF selecionados, identifica vendedores, metas, motos e
                    formas de pagamento e atualiza o banco. Depois, exporte o relatório consolidado.
                  </p>

                  <div className="process-actions">
                    <form
                      onSubmit={(evento) => {
                        evento.preventDefault();
                        processarPdfs();
                      }}
                    >
                      <button type="submit" className="process-button" disabled={ocupado}>
                        Processar PDFs
                      </button>
                    </form>

                    <a href="/exportar-pdf" className="export-pdf-button" onClick={exportar}>
                      <span className="export-pdf-icon">↓</span>
                      Exportar PDF
                    </a>
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* BUSCAR VENDEDORES */}
          <section className="section" id="buscar">
            <div className="section-header">
              <div>
                <div className="section-title">Consultar vendedores</div>
                <div className="section-description">
                  Pesquise um vendedor específico ou utilize &quot;all&quot; para listar todos.
                </div>
              </div>
            </div>

            <div className="search-card">
              <form className="search-form" onSubmit={buscar}>
                <div className="input-wrapper">
                  <input
                    type="text"
                    name="nome"
                    placeholder="Digite um nome ou 'all'"
                    required
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                  />
                </div>

                <button type="submit" className="search-button" disabled={ocupado}>
                  Buscar vendedor
                </button>
              </form>
            </div>

            {vendedores.length ? (
              <div className="seller-list">
                <div className="seller-head" aria-hidden="true">
                  <span>Vendedor</span>
                  <span>Tipo</span>
                  <span>Meta</span>
                  <span>Motos</span>
                  <span>Bônus</span>
                </div>

                {vendedores.map((vendedor) => (
                  <div className="seller-row" key={vendedor.id}>
                    <div className="seller-main">
                      <div className="seller-avatar">{String(vendedor.nome ?? "").slice(0, 2).toUpperCase()}</div>

                      <div>
                        <div className="seller-name">{vendedor.nome}</div>
                        <div className="seller-id">ID: {vendedor.id}</div>
                      </div>
                    </div>

                    <div className="seller-field">
                      <span>Tipo</span>
                      <strong>{vendedor.tipo ?? "Não informado"}</strong>
                    </div>

                    <div className="seller-field">
                      <span>Meta</span>
                      <strong>{vendedor.meta ?? 0}</strong>
                    </div>

                    <div className="seller-field">
                      <span>Motos</span>
                      <strong>{vendedor.motos ?? 0}</strong>
                    </div>

                    <div className="seller-field">
                      <span>Bônus</span>
                      <strong className="bonus">R$ {vendedor.bonus ?? 0}</strong>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                Nenhum vendedor para exibir.
                <br />
                Utilize o campo acima para realizar uma consulta.
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
