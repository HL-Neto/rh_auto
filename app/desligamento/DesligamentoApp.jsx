"use client";

import { Activity, CalendarDays, Download, MessageSquareText, Printer, Search, UserMinus, Users, X } from "lucide-react";
import { useEffect } from "react";

import Sidebar from "@/components/Sidebar";

import { iniciarDashboard } from "./dashboard";

/**
 * Markup do painel de turnover (convertido de FRONT/desligamento.html).
 * O conteúdo dinâmico é preenchido por dashboard.js depois da montagem;
 * por isso este componente não tem estado e nunca re-renderiza.
 */
export default function DesligamentoApp() {
  useEffect(() => iniciarDashboard(), []);

  return (
    <>
      <div className="app">
        <Sidebar
          ativo="desligamento"
          rodape={
            <>
              <span className="sidebar-dot"></span>
              Sistema interno Motomar
            </>
          }
        />

        <main className="main">

        <header className="page-head">
            <div>
                <h1>Painel de <span>turnover</span></h1>
                <p className="subtitle">Acompanhe contratações, desligamentos e opiniões dos colaboradores.</p>
            </div>

            <div className="head-actions">
                <button type="button" className="export-button secondary" id="printReportButton">
                    <Printer />
                    <span>Imprimir</span>
                </button>

                <button type="button" className="export-button" id="exportPdf">
                    <Download />
                    <span>Exportar PDF</span>
                </button>

                <div className="status-chip">
                    <span className="dot"></span>
                    RH Motomar
                </div>
            </div>
        </header>

        <div className="livery" aria-hidden="true"></div>

        <section className="kpis">

            <div className="kpi">
                <div className="kpi-top">
                    <span className="kpi-label">Total de desligamentos</span>
                    <span className="kpi-icon"><UserMinus /></span>
                </div>
                <div className="kpi-value" id="kpiDesligamentos">0</div>
                <div className="kpi-description">Registros na coleção de desligamentos</div>
            </div>

            <div className="kpi">
                <div className="kpi-top">
                    <span className="kpi-label">Funcionários ativos</span>
                    <span className="kpi-icon blue"><Users /></span>
                </div>
                <div className="kpi-value" id="kpiContratacoes">0</div>
                <div className="kpi-description">Registros atuais na coleção contratações</div>
            </div>

            <div className="kpi">
                <div className="kpi-top">
                    <span className="kpi-label">Desligamentos no mês</span>
                    <span className="kpi-icon green"><CalendarDays /></span>
                </div>
                <div className="kpi-value" id="kpiMes">0</div>
                <div className="kpi-description" id="kpiMesDescricao">Desligamentos registrados no mês anterior</div>
            </div>

            <div className="kpi">
                <div className="kpi-top">
                    <span className="kpi-label">Turnover do mês anterior</span>
                    <span className="kpi-icon"><Activity /></span>
                </div>
                <div className="kpi-value" id="kpiTurnover">—</div>
                <div className="kpi-description" id="kpiTurnoverDescricao">Taxa de rotatividade mensal</div>
            </div>

        </section>

        <section className="content-grid">

            <div className="history-column">

                <div className="panel">
                    <div className="panel-header">
                        <div>
                            <div className="panel-title">Histórico de desligamentos</div>
                            <div className="panel-description">Quantidade de desligamentos por mês</div>
                        </div>
                    </div>
                    <div className="chart-area"><canvas id="chartDesligamentos"></canvas></div>
                </div>

                <div className="panel">
                    <div className="panel-header">
                        <div>
                            <div className="panel-title">Histórico de contratações</div>
                            <div className="panel-description">Quantidade de admissões por mês</div>
                        </div>
                    </div>
                    <div className="chart-area"><canvas id="chartContratacoes"></canvas></div>
                </div>

            </div>

            <div className="panel comparison-panel">
                <div className="panel-header">
                    <div>
                        <div className="panel-title">Movimentações registradas</div>
                        <div className="panel-description">Comparação entre os dois tipos de registro</div>
                    </div>
                </div>

                <div className="comparison-chart"><canvas id="chartComparacao"></canvas></div>

                <div className="comparison-legend">
                    <div className="legend-item">
                        <span className="legend-label"><span className="legend-dot" style={{ background: "#e8102e" }}></span>Desligamentos</span>
                        <strong id="legendDesligamentos">0</strong>
                    </div>
                    <div className="legend-item">
                        <span className="legend-label"><span className="legend-dot" style={{ background: "#d7d7de" }}></span>Contratações</span>
                        <strong id="legendContratacoes">0</strong>
                    </div>
                </div>
            </div>

        </section>

        <section className="panel" style={{ marginBottom: "22px" }}>
            <div className="panel-header">
                <div>
                    <div className="panel-title">Evolução do turnover</div>
                    <div className="panel-description">Taxa mensal de rotatividade calculada com o quadro médio de funcionários de cada mês.</div>
                </div>
            </div>

            <div className="chart-area"><canvas id="chartTurnover"></canvas></div>

            <p className="panel-description" style={{ marginTop: "14px" }}>
                O histórico do quadro de funcionários é reconstruído a partir das datas de admissão e desligamento.
            </p>
        </section>

        <section className="panel" style={{ marginBottom: "22px" }}>

            <div className="panel-header">
                <div>
                    <div className="panel-title">Rescisões calculadas</div>
                    <div className="panel-description">
                        Rescisões oficiais importadas da folha de pagamento. Por padrão são exibidos os dados do mês anterior; alterne entre mês atual, ano, período geral ou escolha um mês específico.
                    </div>
                </div>
            </div>

            <div className="rescisoes-tabs" id="rescisoesTabs">
                <button type="button" className="rescisao-tab" data-aba="mes">
                    No mês <span className="tab-count" id="rescisoesCountMes">0</span>
                </button>
                <button type="button" className="rescisao-tab" data-aba="ano">
                    No ano <span className="tab-count" id="rescisoesCountAno">0</span>
                </button>
                <button type="button" className="rescisao-tab" data-aba="geral">
                    Geral <span className="tab-count" id="rescisoesCountGeral">0</span>
                </button>
                <select id="rescisoesMesFiltro" className="rescisao-select" aria-label="Filtrar rescisões por um mês específico">
                    <option value="">Escolher mês...</option>
                </select>
            </div>

            <div className="rescisoes-stats">
                <div className="rescisao-stat">
                    <div className="rescisao-stat-label">RESCISÕES NO PERÍODO</div>
                    <div className="rescisao-stat-value" id="rescisoesQtd">0</div>
                </div>
                <div className="rescisao-stat">
                    <div className="rescisao-stat-label">TOTAL LÍQUIDO PAGO</div>
                    <div className="rescisao-stat-value" id="rescisoesLiquido">R$ 0,00</div>
                </div>
                <div className="rescisao-stat">
                    <div className="rescisao-stat-label">FGTS RESCISÓRIO</div>
                    <div className="rescisao-stat-value" id="rescisoesFgts">R$ 0,00</div>
                </div>
            </div>

            <div className="table-wrap" style={{ maxHeight: "420px" }}>
                <table>
                    <thead>
                        <tr>
                            <th>COLABORADOR</th>
                            <th>EMPRESA / DEPTO</th>
                            <th>ADMISSÃO</th>
                            <th>DEMISSÃO</th>
                            <th>MOTIVO</th>
                            <th>LÍQUIDO</th>
                        </tr>
                    </thead>
                    <tbody id="rescisoesTable">
                        <tr><td colSpan="6" className="loading">Carregando rescisões...</td></tr>
                    </tbody>
                </table>
            </div>

        </section>

        <section className="exit-charts">

            <div className="panel exit-chart-panel full">
                <div className="panel-header">
                    <div>
                        <div className="panel-title">Saídas por cargo</div>
                        <div className="panel-description">Quantidade de desligamentos agrupados por cargo.</div>
                    </div>
                </div>
                <div className="exit-chart-area"><canvas id="chartSaidasCargo"></canvas></div>
            </div>

            <div className="panel exit-chart-panel">
                <div className="panel-header">
                    <div>
                        <div className="panel-title">Tipos de desligamento</div>
                        <div className="panel-description">Distribuição dos tipos de desligamento registrados.</div>
                    </div>
                </div>
                <div className="exit-chart-area"><canvas id="chartTiposDesligamento"></canvas></div>
            </div>

            <div className="panel exit-chart-panel">
                <div className="panel-header">
                    <div>
                        <div className="panel-title">Motivos de saída</div>
                        <div className="panel-description">Motivos informados pelos colaboradores desligados.</div>
                    </div>
                </div>
                <div className="exit-chart-area"><canvas id="chartMotivosSaida"></canvas></div>
            </div>

            <div className="panel exit-chart-panel full">
                <div className="panel-header">
                    <div>
                        <div className="panel-title">Relatos de assédio no ambiente de trabalho</div>
                        <div className="panel-description">
                            Distribuição das respostas registradas na pergunta sobre vivência de situações de assédio.
                        </div>
                    </div>
                </div>
                <div className="exit-chart-area">
                    <canvas id="chartAssedio"></canvas>
                </div>
                <p className="panel-description" style={{ marginTop: "12px" }}>
                    O gráfico apresenta as respostas registradas na entrevista. Ele não representa uma confirmação ou investigação dos relatos.
                </p>
            </div>

        </section>

        <section className="rating-section">

            <div className="panel" style={{ marginBottom: "20px" }}>

                <div className="panel-header">
                    <div>
                        <div className="panel-title">Avaliações da entrevista de desligamento</div>
                        <div className="panel-description">Distribuição das notas de 1 a 5 informadas pelos colaboradores.</div>
                    </div>
                </div>

                <div className="rating-charts">

                    <div className="panel rating-panel">
                        <div className="panel-header">
                            <div>
                                <div className="panel-title">Avaliação da liderança</div>
                                <div className="panel-description">Como os colaboradores avaliaram sua liderança.</div>
                            </div>
                        </div>
                        <div className="rating-chart-area"><canvas id="chartLideranca"></canvas></div>
                        <div className="rating-average"><span>Média das avaliações</span><strong id="mediaLideranca">—</strong></div>
                    </div>

                    <div className="panel rating-panel">
                        <div className="panel-header">
                            <div>
                                <div className="panel-title">Condições de trabalho</div>
                                <div className="panel-description">Percepção sobre as condições de trabalho.</div>
                            </div>
                        </div>
                        <div className="rating-chart-area"><canvas id="chartCondicoes"></canvas></div>
                        <div className="rating-average"><span>Média das avaliações</span><strong id="mediaCondicoes">—</strong></div>
                    </div>

                    <div className="panel rating-panel">
                        <div className="panel-header">
                            <div>
                                <div className="panel-title">Reconhecimento</div>
                                <div className="panel-description">Percepção de reconhecimento profissional.</div>
                            </div>
                        </div>
                        <div className="rating-chart-area"><canvas id="chartReconhecimento"></canvas></div>
                        <div className="rating-average"><span>Média das avaliações</span><strong id="mediaReconhecimento">—</strong></div>
                    </div>

                    <div className="panel rating-panel">
                        <div className="panel-header">
                            <div>
                                <div className="panel-title">Segurança psicológica</div>
                                <div className="panel-description">Percepção de segurança psicológica no ambiente.</div>
                            </div>
                        </div>
                        <div className="rating-chart-area"><canvas id="chartSeguranca"></canvas></div>
                        <div className="rating-average"><span>Média das avaliações</span><strong id="mediaSeguranca">—</strong></div>
                    </div>

                </div>
            </div>

        </section>

        {/* COMENTÁRIOS SEPARADOS POR PERGUNTA */}

        <section className="panel comments-panel">

            <div className="comments-header">

                <div className="comments-heading">
                    <div className="comments-icon"><MessageSquareText /></div>

                    <div>
                        <div className="panel-title">Comentários das entrevistas de desligamento</div>
                        <div className="panel-description">
                            Selecione uma pergunta para ler todas as respostas dos colaboradores.
                        </div>
                    </div>
                </div>

                <span className="comments-count" id="commentsCount">0 comentários</span>

            </div>

            <div className="comments-search">
                <Search />
                <input id="commentsSearch" type="text" placeholder="Buscar pergunta, comentário ou colaborador..." />
            </div>

            <div className="comments-inbox" id="commentsTopics">
                <div className="comments-no-results">Carregando comentários do banco de dados...</div>
            </div>

            <div className="comments-footer">
                As perguntas da entrevista ficam à esquerda; clique em uma delas para ler as respostas. A busca filtra perguntas, colaboradores e textos.
            </div>

        </section>

        <section className="panel table-panel">

            <div className="panel-header">
                <div>
                    <div className="panel-title">Histórico de colaboradores</div>
                    <div className="panel-description">Clique no nome para visualizar a ficha completa.</div>
                </div>

                <div className="table-tools">
                    <div className="search-box">
                        <Search />
                        <input id="searchInput" type="text" placeholder="Buscar colaborador..." />
                    </div>
                    <button className="clear-button" id="clearSearch">Limpar</button>
                </div>
            </div>

            <div className="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>COLABORADOR</th>
                            <th>EMPRESA / CARGO</th>
                            <th>MOVIMENTAÇÃO</th>
                            <th>DATA</th>
                        </tr>
                    </thead>
                    <tbody id="employeeTable">
                        <tr><td colSpan="4" className="loading">Carregando registros...</td></tr>
                    </tbody>
                </table>
            </div>

        </section>

        </main>
      </div>

      <div id="printReport" aria-hidden="true"></div>
      <div id="printSandbox" aria-hidden="true"></div>

      <div className="modal-overlay" id="detailModal" role="dialog" aria-modal="true">

          <div className="modal">

              <div className="modal-header">
                  <div>
                      <div className="modal-kicker" id="modalKicker">FICHA DO COLABORADOR</div>
                      <h2 className="modal-title" id="modalTitle">Detalhes do colaborador</h2>
                      <p className="modal-subtitle" id="modalSubtitle">Informações do registro</p>
                  </div>

                  <button className="modal-close" id="closeModal" aria-label="Fechar">
                      <X />
                  </button>
              </div>

              <div className="modal-body" id="modalContent">
                  <div className="loading">Carregando informações...</div>
              </div>

          </div>
      </div>
    </>
  );
}
