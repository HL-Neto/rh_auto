// Painel de turnover: lógica portada do script de FRONT/desligamento.html.
// O markup fica em DesligamentoApp.jsx; este módulo preenche e controla o painel
// diretamente no DOM, como a página antiga fazia.

import Chart from "chart.js/auto";

/** Monta o painel. Devolve a função de limpeza (remove listeners e gráficos). */
export function iniciarDashboard() {
  const controlador = new AbortController();
  const sinal = controlador.signal;
  const ouvir = (alvo, tipo, fn) => alvo.addEventListener(tipo, fn, { signal: sinal });
  const carregarHtml2pdf = async () => (await import("html2pdf.js")).default;


  Chart.defaults.font.family = "Archivo, sans-serif";
  Chart.defaults.color = "#9a9aa4";

  /* =========================================================
     CONFIGURAÇÕES E VARIÁVEIS
  ========================================================= */

  const API_DESLIGAMENTOS = "/api/desligamentos";
  const API_CONTRATACOES = "/api/contratacoes";

  let desligamentos = [];
  let contratacoes = [];
  let todosRegistros = [];
  let comentariosFiltrados = [];

  const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

  const coresGraficos = [
      "#dc2626","#2563eb","#16a34a","#f59e0b",
      "#9333ea","#0891b2","#ea580c","#64748b",
      "#db2777","#65a30d","#7c3aed","#0f766e",
      "#be123c","#1d4ed8"
  ];

  /* =========================================================
     CAMPOS DA ENTREVISTA
  ========================================================= */

  const camposDesligamento = [
      {label:"Carimbo de data/hora",keys:["Carimbo de data/hora","carimbo_data_hora"]},
      {label:"Nome completo",keys:["Nome Completo:","nome_completo","nome"]},
      {label:"O que mais você valorizou durante seu tempo aqui?",keys:["O que mais você valorizou durante seu tempo aqui?"]},
      {label:"Houve algum fator decisivo para sua saída?",keys:["Houve algum fator decisivo para sua saída? (se for pedido de demissão)"]},
      {label:"Se fosse possível mudar algo na empresa, o que seria?",keys:["Se fosse possível mudar algo na empresa, o que seria?"]},
      {label:"Como você descreveria a cultura da empresa?",keys:["Como você descreveria a cultura da empresa?"]},
      {label:"Você vivenciou alguma situação de assédio?",keys:["Você vivenciou alguma situação de assédio?"]},
      {label:"Como era a comunicação entre equipes e departamentos?",keys:["Como era a comunicação entre equipes e departamentos?"]},
      {label:"O ambiente de trabalho era colaborativo e respeitoso?",keys:["O ambiente de trabalho era colaborativo e respeitoso?"]},
      {label:"Suporte do gestor direto",keys:["Como você avalia o suporte e feedback recebido do seu gestor direto (Supervisor)?"]},
      {label:"Suporte do gestor indireto",keys:["Como você avalia o suporte e feedback recebido do seu gestor indireto (Gerência)?"]},
      {label:"Clareza de expectativas e metas",keys:["Havia clareza de expectativas e metas no seu cargo?"]},
      {label:"Reconhecimento pelo trabalho",keys:["Você recebeu reconhecimento adequado pelo seu trabalho?"]},
      {label:"O que você vai sentir mais falta?",keys:["O que você vai sentir mais falta?"]},
      {label:"Oportunidades de crescimento",keys:["Sentia que havia oportunidades de crescimento e desenvolvimento?"]},
      {label:"Voltaria a trabalhar na empresa?",keys:["Você consideraria voltar a trabalhar aqui no futuro, caso houvesse oportunidade?"]},
      {label:"O que você não vai sentir falta?",keys:["O que você não vai sentir falta?"]},
      {label:"Outros comentários",keys:["Há algo mais que gostaria de compartilhar e não foi mencionado?"]},
      {label:"Avaliação geral",keys:["De 1 a 5 como você avaliaria sua experiência geral na empresa?"]},
      {label:"Tempo de empresa",keys:["Tempo de empresa?","tempo_empresa"]},
      {label:"Departamento",keys:["Qual seu departamento?","departamento"]},
      {label:"Cargo",keys:["Qual se cargo?","Qual seu cargo?","Qual é seu cargo?","cargo"]},
      {label:"Tipo de desligamento",keys:["Tipo de desligamento?","Tipo de desligamento","tipo_desligamento"]},
      {label:"Motivo da saída",keys:["Qual o motivo da saída?","motivo_saida"]},
      {label:"Comentário",keys:["Deixe seu comentário:"]},
      {label:"Avaliação da liderança",keys:["Avalie De 1 a 5 sua liderança."]},
      {label:"Condições de trabalho",keys:["Avalie de 1 a 5  Condições de trabalho.","Avalie de 1 a 5 Condições de trabalho."]},
      {label:"Reconhecimento",keys:["Avalie de 1 a 5 Reconhecimento"]},
      {label:"Segurança psicológica",keys:["Avalie de 1 a 5 Segurança Psicológica"]},
      {label:"O que a Motomar deveria melhorar?",keys:["O que a motomar deveria melhorar?","O que a Motomar deveria melhorar?"]},
      {label:"O que poderia ter evitado sua saída?",keys:["O que podera ter evitado sua saída?","O que poderia ter evitado sua saída?"]},
      {label:"Comentário adicional",keys:["Deixe seu comentário: 2"]},
      {label:"Endereço de e-mail",keys:["Endereço de e-mail"]},
      {label:"Data do desligamento",keys:["Data do desligamento","data_desligamento"]},
      {label:"E-mail",keys:["E-mail","email"]},
      {label:"Pergunta adicional",keys:["O que mais você valorizou durante seu tempo aqui? 2"]}
  ];

  /*
   * Cada objeto representa um painel independente.
   * As chaves alternativas permitem compatibilidade
   * com variações de nomes de campos no Firebase.
   */
  const camposComentarios = [
      {
          label:"O que mais você valorizou durante seu tempo aqui?",
          keys:["O que mais você valorizou durante seu tempo aqui?"]
      },
      {
          label:"Houve algum fator decisivo para sua saída?",
          keys:["Houve algum fator decisivo para sua saída? (se for pedido de demissão)"]
      },
      {
          label:"Se fosse possível mudar algo na empresa, o que seria?",
          keys:["Se fosse possível mudar algo na empresa, o que seria?"]
      },
      {
          label:"Como você descreveria a cultura da empresa?",
          keys:["Como você descreveria a cultura da empresa?"]
      },
      {
          label:"Você vivenciou alguma situação de assédio?",
          keys:["Você vivenciou alguma situação de assédio?"]
      },
      {
          label:"Como era a comunicação entre equipes e departamentos?",
          keys:["Como era a comunicação entre equipes e departamentos?"]
      },
      {
          label:"O que você vai sentir mais falta?",
          keys:["O que você vai sentir mais falta?"]
      },
      {
          label:"O que você não vai sentir falta?",
          keys:["O que você não vai sentir falta?"]
      },
      {
          label:"Outros comentários",
          keys:["Há algo mais que gostaria de compartilhar e não foi mencionado?"]
      },
      {
          label:"Comentário",
          keys:["Deixe seu comentário:"]
      },
      {
          label:"O que a Motomar deveria melhorar?",
          keys:["O que a motomar deveria melhorar?","O que a Motomar deveria melhorar?"]
      },
      {
          label:"O que poderia ter evitado sua saída?",
          keys:["O que podera ter evitado sua saída?","O que poderia ter evitado sua saída?"]
      },
      {
          label:"Comentário adicional",
          keys:["Deixe seu comentário: 2"]
      },
      {
          label:"Pergunta adicional",
          keys:["O que mais você valorizou durante seu tempo aqui? 2"]
      }
  ];

  const camposAvaliacoes = [
      {
          id:"chartLideranca",
          media:"mediaLideranca",
          titulo:"Avaliação da liderança",
          keys:["Avalie De 1 a 5 sua liderança.","Avalie de 1 a 5 sua liderança.","Avaliação da liderança"]
      },
      {
          id:"chartCondicoes",
          media:"mediaCondicoes",
          titulo:"Condições de trabalho",
          keys:["Avalie de 1 a 5  Condições de trabalho.","Avalie de 1 a 5 Condições de trabalho.","Avaliação das condições de trabalho"]
      },
      {
          id:"chartReconhecimento",
          media:"mediaReconhecimento",
          titulo:"Reconhecimento",
          keys:["Avalie de 1 a 5 Reconhecimento","Avalie de 1 a 5 reconhecimento","Avaliação de reconhecimento"]
      },
      {
          id:"chartSeguranca",
          media:"mediaSeguranca",
          titulo:"Segurança psicológica",
          keys:["Avalie de 1 a 5 Segurança Psicológica","Avalie de 1 a 5 segurança psicológica","Avaliação de segurança psicológica"]
      }
  ];

  /* =========================================================
     FUNÇÕES GERAIS
  ========================================================= */

  function escapeHtml(value) {
      return String(value ?? "").replace(/[&<>"']/g, char => ({
          "&":"&amp;",
          "<":"&lt;",
          ">":"&gt;",
          '"':"&quot;",
          "'":"&#039;"
      }[char]));
  }

  function normalizarTexto(value) {
      return String(value ?? "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g,"")
          .toLowerCase()
          .trim()
          .replace(/\s+/g," ");
  }

  function obterValor(item,keys,fallback="") {
      if (!item) return fallback;

      for (const key of keys) {
          if (item[key] !== undefined && item[key] !== null && item[key] !== "") {
              return item[key];
          }
      }

      const mapa = {};

      Object.keys(item).forEach(key => {
          mapa[normalizarTexto(key)] = key;
      });

      for (const key of keys) {
          const encontrada = mapa[normalizarTexto(key)];

          if (encontrada) {
              const valor = item[encontrada];

              if (valor !== undefined && valor !== null && valor !== "") {
                  return valor;
              }
          }
      }

      return fallback;
  }

  function obterNome(item) {
      return obterValor(
          item,
          ["funcionario","nome","colaborador","nome_completo","Nome Completo:","name"],
          "Não informado"
      );
  }

  function obterDepartamento(item) {
      return obterValor(
          item,
          ["departamento","setor","area","empresa","Qual seu departamento?"],
          "Não informado"
      );
  }

  function obterCargo(item) {
      return obterValor(
          item,
          ["cargo","funcao","função","Qual se cargo?","Qual seu cargo?","Qual é seu cargo?"],
          "Não informado"
      );
  }

  function obterDataDesligamento(item) {
      /* data_desligamento vem da rescisão oficial da folha e, quando existe,
         tem prioridade sobre a data de preenchimento do formulário. */
      return obterValor(
          item,
          ["data_desligamento","carimbo_data_hora","Carimbo de data/hora","Data do desligamento","data","data_saida"],
          null
      );
  }

  function obterDataContratacao(item) {
      return obterValor(
          item,
          ["admissao","data_admissao","data_contratacao","contratacao_data","data","Data de contratação"],
          null
      );
  }

  function obterTimestamp(value) {
      if (!value) return null;

      if (typeof value === "object") {
          if (typeof value.toDate === "function") {
              const data = value.toDate();
              return isNaN(data.getTime()) ? null : data;
          }

          const segundos = value.seconds ?? value._seconds;

          if (segundos !== undefined && segundos !== null) {
              return new Date(Number(segundos) * 1000);
          }
      }

      if (typeof value === "number") {
          const date = new Date(value < 100000000000 ? value * 1000 : value);
          return isNaN(date.getTime()) ? null : date;
      }

      if (typeof value === "string") {
          const texto = value.trim();
          const brasileira = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);

          if (brasileira) {
              return new Date(Date.UTC(
                  Number(brasileira[3]),
                  Number(brasileira[2]) - 1,
                  Number(brasileira[1])
              ));
          }

          const data = new Date(texto);
          return isNaN(data.getTime()) ? null : data;
      }

      return null;
  }

  function formatarData(value) {
      const date = obterTimestamp(value);
      if (!date) return "Não informado";
      return date.toLocaleDateString("pt-BR", {timeZone:"UTC"});
  }

  function formatarValor(value) {
      if (value === null || value === undefined || value === "") {
          return "Não informado";
      }

      if (typeof value === "object") {
          if (
              value.seconds !== undefined ||
              value._seconds !== undefined ||
              typeof value.toDate === "function"
          ) {
              return formatarData(value);
          }

          return JSON.stringify(value);
      }

      return String(value);
  }

  function iniciais(nome) {
      return String(nome)
          .split(" ")
          .filter(Boolean)
          .slice(0,2)
          .map(p => p[0])
          .join("")
          .toUpperCase();
  }

  function inicioDoMes(ano,mes) {
      return new Date(Date.UTC(ano,mes,1));
  }

  function fimDoMes(ano,mes) {
      return new Date(Date.UTC(ano,mes+1,0,23,59,59,999));
  }

  /* =========================================================
     CÁLCULO DO QUADRO E TURNOVER
  ========================================================= */

  function calcularQuadroNaData(data) {

      const contratacoesPosteriores = contratacoes.filter(item => {
          const d = obterTimestamp(obterDataContratacao(item));
          return d && d.getTime() > data.getTime();
      }).length;

      const desligamentosPosteriores = desligamentos.filter(item => {
          const d = obterTimestamp(obterDataDesligamento(item));
          return d && d.getTime() > data.getTime();
      }).length;

      return Math.max(
          0,
          contratacoes.length - contratacoesPosteriores + desligamentosPosteriores
      );
  }

  function calcularTurnoverMensal(ano,mes) {

      const inicio = inicioDoMes(ano,mes);
      const fim = fimDoMes(ano,mes);

      const admissoes = contratacoes.filter(item => {
          const d = obterTimestamp(obterDataContratacao(item));
          return d && d.getUTCMonth() === mes && d.getUTCFullYear() === ano;
      }).length;

      const saidas = desligamentos.filter(item => {
          const d = obterTimestamp(obterDataDesligamento(item));
          return d && d.getUTCMonth() === mes && d.getUTCFullYear() === ano;
      }).length;

      const quadroInicial = calcularQuadroNaData(new Date(inicio.getTime() - 1));
      const quadroFinal = calcularQuadroNaData(fim);
      const quadroMedio = (quadroInicial + quadroFinal) / 2;

      if (quadroMedio <= 0) {
          return {
              ano,mes,admissoes,saidas,
              quadroInicial,quadroFinal,quadroMedio,
              turnover:null
          };
      }

      return {
          ano,mes,admissoes,saidas,
          quadroInicial,quadroFinal,quadroMedio,
          turnover:((admissoes + saidas) / 2) / quadroMedio * 100
      };
  }

  function obterHistoricoTurnover() {

      const hoje = new Date();
      const historico = [];

      for (let i = 11; i >= 0; i--) {
          const data = new Date(Date.UTC(
              hoje.getFullYear(),
              hoje.getMonth() - i,
              1
          ));

          historico.push(
              calcularTurnoverMensal(
                  data.getUTCFullYear(),
                  data.getUTCMonth()
              )
          );
      }

      return historico;
  }

  function renderTurnoverChart(historico) {

      const canvas = document.getElementById("chartTurnover");
      if (!canvas) return;

      const existente = Chart.getChart(canvas);
      if (existente) existente.destroy();

      new Chart(canvas, {
          type:"line",
          data:{
              labels:historico.map(item =>
                  `${meses[item.mes]}/${String(item.ano).slice(-2)}`
              ),
              datasets:[{
                  label:"Turnover",
                  data:historico.map(item => item.turnover),
                  borderColor:"#e8102e",
                  backgroundColor:"rgba(232,16,46,.12)",
                  borderWidth:3,
                  fill:true,
                  tension:.35,
                  spanGaps:false,
                  pointRadius:5,
                  pointHoverRadius:7,
                  pointBackgroundColor:"#e8102e"
              }]
          },
          options:{
              responsive:true,
              maintainAspectRatio:false,
              plugins:{
                  legend:{display:false},
                  tooltip:{
                      callbacks:{
                          label:context =>
                              context.raw === null
                                  ? "Sem dados suficientes"
                                  : `Turnover: ${context.raw.toFixed(2)}%`
                      }
                  }
              },
              scales:{
                  x:{grid:{display:false},ticks:{color:"#9a9aa4"}},
                  y:{
                      beginAtZero:true,
                      ticks:{
                          color:"#9a9aa4",
                          callback:value => `${value}%`
                      },
                      grid:{color:"rgba(255,255,255,.07)"}
                  }
              }
          }
      });
  }

  /* =========================================================
     CONSULTA À API
  ========================================================= */

  async function buscarEndpoint(url,chave) {

      const response = await fetch(url, {
          method:"GET",
          headers:{"Accept":"application/json"},
          cache:"no-store"
      });

      if (!response.ok) {
          throw new Error(`Erro HTTP ${response.status} ao consultar ${url}`);
      }

      const json = await response.json();

      if (Array.isArray(json)) return json;
      if (Array.isArray(json[chave])) return json[chave];
      if (Array.isArray(json.data)) return json.data;
      if (Array.isArray(json.registros)) return json.registros;

      console.warn(`Formato inesperado na API ${url}:`,json);
      return [];
  }

  /* =========================================================
     COMENTÁRIOS ORGANIZADOS POR TÓPICO
  ========================================================= */

  function respostaValida(resposta) {

      if (resposta === null || resposta === undefined) return false;

      const texto = String(resposta).trim();

      if (!texto) return false;

      const normalizado = normalizarTexto(texto);

      return ![
          "nao informado",
          "n/a",
          "null",
          "undefined"
      ].includes(normalizado);
  }

  function prepararComentarios() {

      comentariosFiltrados = [];

      desligamentos.forEach(item => {

          camposComentarios.forEach((campo,index) => {

              const resposta = obterValor(item,campo.keys,"");

              if (!respostaValida(resposta)) return;

              comentariosFiltrados.push({
                  id:`${item.id ?? obterNome(item)}-${index}`,
                  nome:obterNome(item),
                  pergunta:campo.label,
                  comentario:String(resposta).trim(),
                  departamento:obterDepartamento(item),
                  data:obterDataDesligamento(item)
              });

          });

      });

      renderComentarios(comentariosFiltrados);
  }

  /*
   * Comentários em formato de caixa de entrada: as perguntas da
   * entrevista ficam em uma lista à esquerda e as respostas da
   * pergunta selecionada aparecem no painel à direita.
   */

  let topicoAtivo = null;

  function renderComentarios(registros) {

      const container = document.getElementById("commentsTopics");
      const contador = document.getElementById("commentsCount");

      const busca = normalizarTexto(
          document.getElementById("commentsSearch").value
      );

      const filtrados = registros.filter(item => {

          if (!busca) return true;

          return (
              normalizarTexto(item.nome).includes(busca) ||
              normalizarTexto(item.comentario).includes(busca) ||
              normalizarTexto(item.departamento).includes(busca) ||
              normalizarTexto(item.pergunta).includes(busca)
          );

      });

      contador.textContent =
          `${filtrados.length} ${filtrados.length === 1 ? "comentário" : "comentários"}`;

      const grupos = camposComentarios
          .map(campo => ({
              label:campo.label,
              respostas:filtrados.filter(item => item.pergunta === campo.label)
          }))
          .filter(grupo => grupo.respostas.length > 0);

      if (!grupos.length) {

          container.innerHTML = `
              <div class="comments-no-results">
                  <strong>Nenhum comentário encontrado.</strong><br>
                  Não há respostas correspondentes à busca ou os campos ainda não possuem respostas registradas.
              </div>
          `;

          return;
      }

      if (!grupos.some(grupo => grupo.label === topicoAtivo)) {
          topicoAtivo = grupos[0].label;
      }

      const ativo = grupos.find(grupo => grupo.label === topicoAtivo);

      container.innerHTML = `

          <nav class="inbox-rail" aria-label="Perguntas da entrevista">

              ${grupos.map(grupo => `

                  <button
                      type="button"
                      class="inbox-topic ${grupo.label === topicoAtivo ? "ativo" : ""}"
                      data-pergunta="${escapeHtml(grupo.label)}">

                      <span class="inbox-topic-label">${escapeHtml(grupo.label)}</span>

                      <span class="inbox-topic-count">${grupo.respostas.length}</span>

                  </button>

              `).join("")}

          </nav>

          <div class="inbox-feed">

              <div class="inbox-feed-header">

                  <h3>${escapeHtml(ativo.label)}</h3>

                  <span>
                      ${ativo.respostas.length}
                      ${ativo.respostas.length === 1 ? "resposta" : "respostas"}
                  </span>

              </div>

              <div class="inbox-feed-list">

                  ${ativo.respostas.map(item => `

                      <article class="feed-comment">

                          <div class="feed-comment-top">

                              <div class="topic-avatar">
                                  ${escapeHtml(iniciais(
                                      item.nome === "Não informado" ? "RH" : item.nome
                                  ))}
                              </div>

                              <div class="topic-person">

                                  <div class="topic-person-name">
                                      ${escapeHtml(item.nome)}
                                  </div>

                                  <div class="topic-person-meta">
                                      ${escapeHtml(item.departamento)}
                                      ${item.data ? " · " + escapeHtml(formatarData(item.data)) : ""}
                                  </div>

                              </div>

                          </div>

                          <p class="feed-comment-text">
                              ${escapeHtml(item.comentario)}
                          </p>

                      </article>

                  `).join("")}

              </div>

          </div>

      `;

      container.querySelectorAll(".inbox-topic").forEach(botao => {

          ouvir(botao, "click",() => {
              topicoAtivo = botao.dataset.pergunta;
              renderComentarios(comentariosFiltrados);
          });

      });
  }


  ouvir(document.getElementById("commentsSearch"), "input",() => {
      renderComentarios(comentariosFiltrados);
  });

  /* =========================================================
     CARREGAMENTO DOS DADOS
  ========================================================= */

  async function buscarDados() {

      const tbody = document.getElementById("employeeTable");

      tbody.innerHTML = `
          <tr>
              <td colspan="4" class="loading">Consultando registros...</td>
          </tr>
      `;

      try {

          desligamentos = await buscarEndpoint(
              API_DESLIGAMENTOS,
              "desligamentos"
          );

          prepararComentarios();

          try {

              contratacoes = await buscarEndpoint(
                  API_CONTRATACOES,
                  "contratacoes"
              );

          } catch(error) {

              console.warn("Não foi possível carregar contratações:",error);
              contratacoes = [];

          }

          if (sinal.aborted) return;

          console.log("Desligamentos:",desligamentos);
          console.log("Contratações:",contratacoes);

          atualizarDashboard();

      } catch(error) {

          if (sinal.aborted) return;

          console.error("Erro ao carregar desligamentos:",error);

          document.getElementById("commentsTopics").innerHTML = `
              <div class="comments-no-results">
                  Não foi possível carregar os comentários.
                  Verifique a rota <strong>/api/desligamentos</strong>
                  e o console do navegador.
              </div>
          `;

          tbody.innerHTML = `
              <tr>
                  <td colspan="4" class="empty-state">
                      Erro ao consultar os desligamentos.
                      Verifique a rota /api/desligamentos e o console do navegador.
                  </td>
              </tr>
          `;

      }
  }

  /* =========================================================
     ATUALIZAÇÃO DO DASHBOARD
  ========================================================= */

  function atualizarDashboard() {

      document.getElementById("kpiDesligamentos").textContent =
          desligamentos.length;

      document.getElementById("kpiContratacoes").textContent =
          contratacoes.length;

      const historico = obterHistoricoTurnover();
      const atual = historico[historico.length - 1];

      /* O card usa sempre o mês anterior (fechado), não o mês corrente. */
      const mesAnterior = historico[historico.length - 2] ?? atual;

      document.getElementById("kpiMes").textContent = mesAnterior.saidas;

      document.getElementById("kpiMesDescricao").textContent =
          `Desligamentos registrados em ${meses[mesAnterior.mes]}/${mesAnterior.ano}`;

      if (mesAnterior.turnover !== null) {

          document.getElementById("kpiTurnover").textContent =
              `${mesAnterior.turnover.toFixed(2)}%`;

          document.getElementById("kpiTurnoverDescricao").textContent =
              `${meses[mesAnterior.mes]}/${mesAnterior.ano} · Quadro médio: ${mesAnterior.quadroMedio.toFixed(1)} funcionários`;

      } else {

          document.getElementById("kpiTurnover").textContent = "—";

          document.getElementById("kpiTurnoverDescricao").textContent =
              "Não há quadro médio suficiente para calcular";

      }

      document.getElementById("legendDesligamentos").textContent =
          desligamentos.length;

      document.getElementById("legendContratacoes").textContent =
          contratacoes.length;

      todosRegistros = [

          ...desligamentos.map(item => ({
              ...item,
              tipoMovimentacao:"Desligamento",
              dataMovimentacao:obterDataDesligamento(item)
          })),

          ...contratacoes.map(item => ({
              ...item,
              tipoMovimentacao:"Contratação",
              dataMovimentacao:obterDataContratacao(item)
          }))

      ];

      todosRegistros.sort((a,b) => {

          const da = obterTimestamp(a.dataMovimentacao);
          const db = obterTimestamp(b.dataMovimentacao);

          return (db?.getTime() || 0) - (da?.getTime() || 0);

      });

      renderEmployees(todosRegistros);
      renderCharts();
      renderTurnoverChart(historico);
      renderRatingCharts();
      renderRescisoes();
  }

  /* =========================================================
     RESCISÕES CALCULADAS (ABAS MÊS / ANO / GERAL)
  ========================================================= */

  let abaRescisoes = "ano";
  let rescisoesAtuais = [];

  /* Mês específico selecionado no formato "ano-mes" (mes de 0 a 11).
     Quando preenchido, tem prioridade sobre as abas. Por padrão a seção
     abre mostrando os dados do mês anterior. */
  let mesRescisoes = "";
  let mesRescisoesInicializado = false;

  function chaveMesAnterior() {
      const hoje = new Date();
      const anterior = new Date(hoje.getFullYear(),hoje.getMonth() - 1,1);
      return `${anterior.getFullYear()}-${anterior.getMonth()}`;
  }

  function formatarMoeda(valor) {
      return (Number(valor) || 0).toLocaleString("pt-BR", {
          style:"currency",
          currency:"BRL"
      });
  }

  function filtrarRescisoes(registros,aba,mesEspecifico) {

      if (mesEspecifico) {

          const [ano,mes] = mesEspecifico.split("-").map(Number);

          return registros.filter(item => {
              const data = obterTimestamp(item.data_desligamento);
              return data &&
                  data.getUTCFullYear() === ano &&
                  data.getUTCMonth() === mes;
          });
      }

      if (aba === "geral") return registros;

      const agora = new Date();

      return registros.filter(item => {

          const data = obterTimestamp(item.data_desligamento);
          if (!data) return false;

          if (data.getUTCFullYear() !== agora.getFullYear()) return false;

          return aba === "ano" || data.getUTCMonth() === agora.getMonth();

      });
  }

  function popularFiltroMeses(registros) {

      const select = document.getElementById("rescisoesMesFiltro");
      if (!select) return;

      const chaves = new Set([chaveMesAnterior()]);

      registros.forEach(item => {
          const data = obterTimestamp(item.data_desligamento);
          if (data) chaves.add(`${data.getUTCFullYear()}-${data.getUTCMonth()}`);
      });

      const ordenadas = Array.from(chaves).sort((a,b) => {
          const [anoA,mesA] = a.split("-").map(Number);
          const [anoB,mesB] = b.split("-").map(Number);
          return (anoB * 12 + mesB) - (anoA * 12 + mesA);
      });

      select.innerHTML =
          `<option value="">Escolher mês...</option>` +
          ordenadas.map(chave => {
              const [ano,mes] = chave.split("-").map(Number);
              return `<option value="${chave}">${meses[mes]}/${ano}</option>`;
          }).join("");

      select.value = mesRescisoes;
      select.classList.toggle("ativo",Boolean(mesRescisoes));
  }

  function renderRescisoes() {

      const tbody = document.getElementById("rescisoesTable");
      if (!tbody) return;

      const todas = desligamentos.filter(item => item.rescisao === true);

      if (!mesRescisoesInicializado) {
          mesRescisoes = chaveMesAnterior();
          mesRescisoesInicializado = true;
      }

      popularFiltroMeses(todas);

      document.getElementById("rescisoesCountMes").textContent =
          filtrarRescisoes(todas,"mes").length;

      document.getElementById("rescisoesCountAno").textContent =
          filtrarRescisoes(todas,"ano").length;

      document.getElementById("rescisoesCountGeral").textContent =
          todas.length;

      document.querySelectorAll("#rescisoesTabs .rescisao-tab").forEach(tab => {
          tab.classList.toggle(
              "ativo",
              !mesRescisoes && tab.dataset.aba === abaRescisoes
          );
      });

      const atual = filtrarRescisoes(todas,abaRescisoes,mesRescisoes)
          .slice()
          .sort((a,b) => {
              const da = obterTimestamp(a.data_desligamento);
              const db = obterTimestamp(b.data_desligamento);
              return (db?.getTime() || 0) - (da?.getTime() || 0);
          });

      const totalLiquido = atual.reduce(
          (soma,item) => soma + (Number(item.valor_liquido) || 0),
          0
      );

      const totalFgts = atual.reduce(
          (soma,item) => soma + (Number(item.fgts_rescisorio) || 0),
          0
      );

      rescisoesAtuais = atual;

      document.getElementById("rescisoesQtd").textContent = atual.length;
      document.getElementById("rescisoesLiquido").textContent = formatarMoeda(totalLiquido);
      document.getElementById("rescisoesFgts").textContent = formatarMoeda(totalFgts);

      if (!atual.length) {

          tbody.innerHTML = `
              <tr>
                  <td colspan="6" class="empty-state">
                      Nenhuma rescisão registrada neste período.
                  </td>
              </tr>
          `;

          return;
      }

      tbody.innerHTML = atual.map((item,index) => `

          <tr>

              <td>
                  <button class="person-name" data-rescisao-index="${index}">
                      ${escapeHtml(obterNome(item))}
                  </button>
                  <span class="person-hint">Ver ficha da rescisão</span>
              </td>

              <td>
                  ${escapeHtml(obterValor(item,["empresa"],"Não informado"))}
                  <span class="person-hint">
                      ${escapeHtml(obterValor(item,["departamento_oficial","departamento"],"Não informado"))}
                  </span>
              </td>

              <td>${escapeHtml(formatarData(item.data_admissao))}</td>

              <td>${escapeHtml(formatarData(item.data_desligamento))}</td>

              <td>${escapeHtml(obterValor(item,["motivo_rescisao"],"Não informado"))}</td>

              <td style="color:#f2f2f5;font-weight:700;white-space:nowrap">
                  ${escapeHtml(formatarMoeda(item.valor_liquido))}
              </td>

          </tr>

      `).join("");

      tbody.querySelectorAll(".person-name").forEach(button => {

          ouvir(button, "click",() => {
              abrirFicha({
                  ...atual[Number(button.dataset.rescisaoIndex)],
                  tipoMovimentacao:"Desligamento"
              });
          });

      });
  }

  ouvir(document.getElementById("rescisoesTabs"), "click",event => {

      const botao = event.target.closest(".rescisao-tab");
      if (!botao) return;

      abaRescisoes = botao.dataset.aba;
      mesRescisoes = "";

      renderRescisoes();
  });

  ouvir(document.getElementById("rescisoesMesFiltro"), "change",event => {
      mesRescisoes = event.target.value;
      renderRescisoes();
  });

  /* =========================================================
     TABELA DE COLABORADORES
  ========================================================= */

  function renderEmployees(registros) {

      const tbody = document.getElementById("employeeTable");

      if (!registros.length) {

          tbody.innerHTML = `
              <tr>
                  <td colspan="4" class="empty-state">
                      Nenhum registro encontrado.
                  </td>
              </tr>
          `;

          return;
      }

      tbody.innerHTML = registros.map((item,index) => `

          <tr>

              <td>
                  <button class="person-name" data-index="${index}">
                      ${escapeHtml(obterNome(item))}
                  </button>

                  <span class="person-hint">Ver ficha profissional</span>
              </td>

              <td>
                  ${escapeHtml(obterDepartamento(item))}
                  <span class="person-hint">${escapeHtml(obterCargo(item))}</span>
              </td>

              <td>
                  <span class="movement ${item.tipoMovimentacao === "Desligamento" ? "exit" : "hire"}">
                      ${item.tipoMovimentacao}
                  </span>
              </td>

              <td>${escapeHtml(formatarData(item.dataMovimentacao))}</td>

          </tr>

      `).join("");

      tbody.querySelectorAll(".person-name").forEach(button => {

          ouvir(button, "click",() => {
              abrirFicha(registros[Number(button.dataset.index)]);
          });

      });
  }

  /* =========================================================
     AGRUPAMENTO DE RESPOSTAS
  ========================================================= */

  function agruparRespostas(registros,chaves) {

      const contagem = new Map();

      registros.forEach(item => {

          const resposta = obterValor(item,chaves,"");

          if (resposta === null || resposta === undefined || resposta === "") {
              return;
          }

          const respostas = Array.isArray(resposta) ? resposta : [resposta];

          respostas.forEach(valor => {

              if (valor === null || valor === undefined) return;

              const original = String(valor)
                  .trim()
                  .replace(/\s+/g," ")
                  .replace(/[.!;]+$/g,"");

              if (!original) return;

              const chave = normalizarTexto(original);

              if (!contagem.has(chave)) {
                  contagem.set(chave,{
                      label:original,
                      total:0
                  });
              }

              contagem.get(chave).total++;

          });

      });

      return Array.from(contagem.values())
          .sort((a,b) => b.total - a.total);
  }

  /* =========================================================
     GRÁFICOS DE PIZZA
  ========================================================= */

  /*
   * Paleta fixa do donut: tons de vermelho alternados com neutros,
   * validada para contraste sobre o painel escuro. A identidade de
   * cada categoria nunca depende só da cor: há legenda com valores
   * e percentuais desenhados nas fatias maiores.
   */
  const CORES_DONUT = [
      "#e8102e","#d7d7de","#ff7682","#70707c",
      "#d41f35","#f2f2f5","#ff9ea8","#9a9aa4"
  ];

  function corDoRotulo(hex) {

      const r = parseInt(hex.slice(1,3),16);
      const g = parseInt(hex.slice(3,5),16);
      const b = parseInt(hex.slice(5,7),16);

      const luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      return luminancia > 0.6 ? "#101014" : "#f2f2f5";
  }

  function agruparExcedentes(dados,limite) {

      if (dados.length <= limite) return dados;

      const principais = dados.slice(0,limite - 1);
      const resto = dados.slice(limite - 1);

      const totalResto = resto.reduce(
          (soma,item) => soma + (Number(item.total) || 0),
          0
      );

      return principais.concat([{label:"Demais respostas",total:totalResto}]);
  }

  function criarGraficoPizza(canvasId,dados,titulo) {

      const canvas = document.getElementById(canvasId);
      if (!canvas) return;

      const existente = Chart.getChart(canvas);
      if (existente) existente.destroy();

      const area = canvas.parentElement.classList.contains("donut-wrap")
          ? canvas.parentElement.parentElement
          : canvas.parentElement;

      area.classList.add("donut-area");

      let wrap = area.querySelector(".donut-wrap");

      if (!wrap) {
          wrap = document.createElement("div");
          wrap.className = "donut-wrap";
          area.insertBefore(wrap,canvas);
          wrap.appendChild(canvas);
      }

      let legenda = area.querySelector(".donut-legend");

      if (!legenda) {
          legenda = document.createElement("div");
          legenda.className = "donut-legend";
          area.appendChild(legenda);
      }

      const mensagemAnterior = area.querySelector(".chart-empty");
      if (mensagemAnterior) mensagemAnterior.remove();

      const agrupados = agruparExcedentes(dados,CORES_DONUT.length);
      const labels = agrupados.map(item => item.label);
      const valores = agrupados.map(item => Number(item.total) || 0);
      const total = valores.reduce((s,v) => s + v,0);

      if (total === 0) {

          wrap.style.display = "none";
          legenda.style.display = "none";

          const mensagem = document.createElement("div");
          mensagem.className = "chart-empty";
          mensagem.textContent = "Nenhum registro disponível para este indicador.";

          area.appendChild(mensagem);
          return;
      }

      wrap.style.display = "";
      legenda.style.display = "";

      const cores = valores.map((_,i) => CORES_DONUT[i % CORES_DONUT.length]);

      legenda.innerHTML = agrupados.map((item,i) => {

          const pct = (valores[i] / total * 100).toFixed(1).replace(".",",");

          return `
              <div class="donut-row">
                  <span class="donut-dot" style="background:${cores[i]}"></span>
                  <span class="donut-label" title="${escapeHtml(item.label)}">${escapeHtml(item.label)}</span>
                  <span class="donut-val">${valores[i]} · ${pct}%</span>
              </div>
          `;

      }).join("");

      new Chart(canvas, {

          type:"doughnut",

          data:{
              labels,
              datasets:[{
                  label:titulo,
                  data:valores,
                  backgroundColor:cores,
                  borderColor:"#16161b",
                  borderWidth:3,
                  hoverBorderColor:"#16161b",
                  hoverOffset:8
              }]
          },

          options:{
              responsive:true,
              maintainAspectRatio:false,
              cutout:"62%",
              layout:{padding:10},
              plugins:{
                  legend:{display:false},
                  tooltip:{
                      backgroundColor:"#101014",
                      padding:12,
                      callbacks:{
                          label:context => {
                              const valor = Number(context.raw) || 0;
                              return ` ${context.label}: ${valor} (${(valor / total * 100).toFixed(1)}%)`;
                          }
                      }
                  }
              }
          },

          plugins:[{
              id:"donutInfo",

              // Total no centro e percentual nas fatias maiores.
              afterDatasetsDraw(chart) {

                  const {ctx} = chart;
                  const meta = chart.getDatasetMeta(0);
                  const dataset = chart.data.datasets[0];

                  if (!meta.data.length) return;

                  const centro = meta.data[0];

                  ctx.save();
                  ctx.textAlign = "center";
                  ctx.textBaseline = "middle";
                  ctx.fillStyle = "#f2f2f5";
                  ctx.font = "800 22px Archivo, sans-serif";
                  ctx.fillText(String(total),centro.x,centro.y - 7);
                  ctx.fillStyle = "#9a9aa4";
                  ctx.font = "600 10px Archivo, sans-serif";
                  ctx.fillText(
                      total === 1 ? "resposta" : "respostas",
                      centro.x,
                      centro.y + 13
                  );
                  ctx.restore();

                  meta.data.forEach((fatia,index) => {

                      const valor = Number(dataset.data[index]) || 0;
                      const pct = total ? valor / total * 100 : 0;

                      if (pct < 8) return;

                      const pos = fatia.tooltipPosition();

                      ctx.save();
                      ctx.fillStyle = corDoRotulo(cores[index]);
                      ctx.font = "bold 11px Archivo, sans-serif";
                      ctx.textAlign = "center";
                      ctx.textBaseline = "middle";
                      ctx.fillText(pct.toFixed(0) + "%",pos.x,pos.y);
                      ctx.restore();

                  });

              }

          }]

      });

  }

  /* =========================================================
     GRÁFICO DE ASSÉDIO
  ========================================================= */

  function renderGraficoAssedio() {
      criarGraficoPizza(
          "chartAssedio",
          dadosAssedio(),
          "Respostas sobre situações de assédio"
      );
  }

  function dadosAssedio() {

      const dados = agruparRespostas(
          desligamentos,
          ["Você vivenciou alguma situação de assédio?"]
      ).filter(item =>
          !["","nao informado","n/a"].includes(normalizarTexto(item.label))
      );

      /* Todas as variações afirmativas ("Sim", "Sim, presenciei", etc.)
         são somadas em uma única categoria "Sim". */
      let totalSim = 0;

      const restantes = dados.filter(item => {

          if (/^sim\b/.test(normalizarTexto(item.label))) {
              totalSim += Number(item.total) || 0;
              return false;
          }

          return true;

      });

      if (totalSim > 0) {
          restantes.push({label:"Sim",total:totalSim});
      }

      return restantes.sort((a,b) => b.total - a.total);

  }

  /* =========================================================
     GRÁFICOS DE DESLIGAMENTO
  ========================================================= */

  function ajustarMotivos(dados) {

      /*
       * Regras de negócio:
       * - "Salário/Benefício" e "Melhor proposta" são exibidos
       *   como uma única categoria.
       * - Respostas "outros" também entram nessa categoria.
       */
      const rotuloCombinado = "Salário / Benefício / Melhor proposta";
      let totalCombinado = 0;

      const restantes = dados.filter(item => {

          const rotulo = normalizarTexto(item.label);

          const combinar =
              rotulo === "outros" ||
              rotulo === "outro" ||
              rotulo.includes("salario") ||
              rotulo.includes("beneficio") ||
              rotulo.includes("melhor proposta") ||
              rotulo.includes("proposta melhor");

          if (combinar) {
              totalCombinado += Number(item.total) || 0;
              return false;
          }

          return true;

      });

      if (totalCombinado > 0) {
          restantes.push({label:rotuloCombinado,total:totalCombinado});
      }

      return restantes.sort((a,b) => b.total - a.total);
  }


  function renderExitCharts() {
      const dados = dadosSaidas();
      criarGraficoPizza("chartSaidasCargo",dados.cargo,"Saídas por cargo");
      criarGraficoPizza("chartTiposDesligamento",dados.tipo,"Tipos de desligamento");
      criarGraficoPizza("chartMotivosSaida",dados.motivo,"Motivos de saída");
  }

  function dadosSaidas() {

      const dadosCargo = agruparRespostas(
          desligamentos,
          [
              "Qual se cargo?",
              "Qual seu cargo?",
              "Qual é seu cargo?",
              "cargo",
              "funcao",
              "função"
          ]
      ).filter(item =>
          !["","nao informado"].includes(normalizarTexto(item.label))
      );

      const dadosTipo = agruparRespostas(
          desligamentos,
          [
              "Tipo de desligamento?",
              "Tipo de desligamento",
              "tipo_desligamento",
              "tipo de desligamento"
          ]
      );

      const dadosMotivo = agruparRespostas(
          desligamentos,
          [
              "Qual o motivo da saída?",
              "motivo_saida",
              "motivo da saída"
          ]
      );

      return {
          cargo:dadosCargo,
          tipo:dadosTipo,
          motivo:ajustarMotivos(dadosMotivo)
      };
  }

  /* =========================================================
     GRÁFICOS DE HISTÓRICO
  ========================================================= */

  function serieMensal() {

      const labels = [];
      const saidas = [];
      const entradas = [];
      const hoje = new Date();

      for (let i = 11; i >= 0; i--) {

          const date = new Date(Date.UTC(
              hoje.getFullYear(),
              hoje.getMonth() - i,
              1
          ));

          labels.push(
              `${meses[date.getUTCMonth()]}/${String(date.getUTCFullYear()).slice(-2)}`
          );

          saidas.push(
              desligamentos.filter(item => {

                  const d = obterTimestamp(obterDataDesligamento(item));

                  return d &&
                      d.getUTCMonth() === date.getUTCMonth() &&
                      d.getUTCFullYear() === date.getUTCFullYear();

              }).length
          );

          entradas.push(
              contratacoes.filter(item => {

                  const d = obterTimestamp(obterDataContratacao(item));

                  return d &&
                      d.getUTCMonth() === date.getUTCMonth() &&
                      d.getUTCFullYear() === date.getUTCFullYear();

              }).length
          );

      }

      return {labels,saidas,entradas};
  }

  function renderCharts() {

      const {labels,saidas,entradas} = serieMensal();

      const options = {
          responsive:true,
          maintainAspectRatio:false,
          plugins:{legend:{display:false}},
          scales:{
              x:{
                  grid:{display:false},
                  ticks:{color:"#9a9aa4",font:{size:10}}
              },
              y:{
                  beginAtZero:true,
                  ticks:{
                      color:"#9a9aa4",
                      precision:0,
                      stepSize:1
                  },
                  grid:{color:"rgba(255,255,255,.07)"}
              }
          }
      };

      const configuracoes = [
          ["chartDesligamentos",saidas,"rgba(232,16,46,.82)","#e8102e"],
          ["chartContratacoes",entradas,"rgba(242,242,245,.78)","#d7d7de"]
      ];

      configuracoes.forEach(([id,dados,fundo,borda]) => {

          const canvas = document.getElementById(id);
          const existente = Chart.getChart(canvas);

          if (existente) existente.destroy();

          new Chart(canvas, {
              type:"bar",
              data:{
                  labels,
                  datasets:[{
                      data:dados,
                      backgroundColor:fundo,
                      borderColor:borda,
                      borderWidth:1,
                      borderRadius:5,
                      maxBarThickness:25
                  }]
              },
              options
          });

      });

      const comparacao = document.getElementById("chartComparacao");
      const existente = Chart.getChart(comparacao);

      if (existente) existente.destroy();

      new Chart(comparacao, {
          type:"doughnut",
          data:{
              labels:["Desligamentos","Contratações"],
              datasets:[{
                  data:[desligamentos.length,contratacoes.length],
                  backgroundColor:["#e8102e","#d7d7de"],
                  borderColor:"#16161b",
                  borderWidth:4,
                  hoverOffset:7
              }]
          },
          options:{
              responsive:true,
              maintainAspectRatio:false,
              cutout:"72%",
              plugins:{legend:{display:false}}
          }
      });

      renderExitCharts();
      renderGraficoAssedio();

  }

  /* =========================================================
     GRÁFICOS DAS AVALIAÇÕES DE 1 A 5
  ========================================================= */

  function extrairNota(valor) {

      if (valor === null || valor === undefined || valor === "") {
          return null;
      }

      if (typeof valor === "number") {
          return Number.isInteger(valor) && valor >= 1 && valor <= 5
              ? valor
              : null;
      }

      const texto = String(valor).trim();
      const match = texto.match(/(?:^|\D)([1-5])(?:\s|$|[-–—().])/);

      if (!match) return null;

      const nota = Number(match[1]);
      return nota >= 1 && nota <= 5 ? nota : null;
  }

  function calcularDistribuicaoNotas(registros,chaves) {

      const distribuicao = {1:0,2:0,3:0,4:0,5:0};

      let soma = 0;
      let total = 0;

      registros.forEach(item => {

          const valor = obterValor(item,chaves,null);
          const nota = extrairNota(valor);

          if (nota === null) return;

          distribuicao[nota]++;
          soma += nota;
          total++;

      });

      return {
          distribuicao,
          soma,
          total,
          media:total ? soma / total : null
      };
  }

  function criarGraficoAvaliacao(config) {

      const canvas = document.getElementById(config.id);
      const mediaElemento = document.getElementById(config.media);

      if (!canvas || !mediaElemento) return;

      const resultado = calcularDistribuicaoNotas(
          desligamentos,
          config.keys
      );

      const existente = Chart.getChart(canvas);
      if (existente) existente.destroy();

      mediaElemento.textContent =
          resultado.media !== null
              ? resultado.media.toFixed(2).replace(".",",")
              : "—";

      const area = canvas.parentElement;
      const mensagemAnterior = area.querySelector(".chart-empty");

      if (mensagemAnterior) mensagemAnterior.remove();

      if (resultado.total === 0) {

          canvas.style.display = "none";

          const mensagem = document.createElement("div");
          mensagem.className = "chart-empty";
          mensagem.textContent = "Nenhuma avaliação válida encontrada no banco de dados.";

          area.appendChild(mensagem);
          return;
      }

      canvas.style.display = "block";

      new Chart(canvas, {
          type:"bar",
          data:{
              labels:["1","2","3","4","5"],
              datasets:[{
                  label:"Quantidade de respostas",
                  data:[1,2,3,4,5].map(nota => resultado.distribuicao[nota]),
                  backgroundColor:"rgba(232,16,46,.82)",
                  borderColor:"#e8102e",
                  borderWidth:1,
                  borderRadius:7,
                  borderSkipped:false,
                  maxBarThickness:48
              }]
          },
          options:{
              responsive:true,
              maintainAspectRatio:false,
              plugins:{
                  legend:{display:false},
                  tooltip:{
                      callbacks:{
                          label:context =>
                              `${context.raw} ${context.raw === 1 ? "resposta" : "respostas"}`
                      },
                      backgroundColor:"#101014",
                      padding:12
                  }
              },
              scales:{
                  x:{
                      title:{
                          display:true,
                          text:"Nota atribuída",
                          color:"#9a9aa4",
                          font:{size:11}
                      },
                      grid:{display:false},
                      ticks:{color:"#c9c9d1",font:{weight:"bold"}}
                  },
                  y:{
                      beginAtZero:true,
                      ticks:{
                          precision:0,
                          stepSize:1,
                          color:"#9a9aa4"
                      },
                      grid:{color:"rgba(255,255,255,.07)"},
                      title:{
                          display:true,
                          text:"Quantidade de respostas",
                          color:"#9a9aa4",
                          font:{size:11}
                      }
                  }
              }
          }
      });

  }

  function renderRatingCharts() {
      camposAvaliacoes.forEach(criarGraficoAvaliacao);
  }

  /* =========================================================
     FICHA DO COLABORADOR
  ========================================================= */

  function criarCard(label,value) {

      const text = formatarValor(value);
      const empty = text === "Não informado";

      return `
          <div class="detail-card">
              <div class="detail-label">${escapeHtml(label)}</div>
              <div class="detail-value ${empty ? "empty" : ""}">
                  ${escapeHtml(text)}
              </div>
          </div>
      `;
  }

  function criarSecaoRescisao(item) {

      return `
          <section class="detail-section">

              <h3 class="detail-section-title">Dados da rescisão</h3>

              <div class="detail-grid">
                  ${criarCard("Matrícula",obterValor(item,["matricula"]))}
                  ${criarCard("Empresa",obterValor(item,["empresa"]))}
                  ${criarCard("Departamento",obterValor(item,["departamento_oficial","departamento"]))}
                  ${criarCard("Motivo da rescisão",obterValor(item,["motivo_rescisao"]))}
                  ${criarCard("Data de admissão",formatarData(item.data_admissao))}
                  ${criarCard("Aviso prévio",item.data_aviso ? formatarData(item.data_aviso) : "")}
                  ${criarCard("Data da demissão",formatarData(item.data_desligamento))}
                  ${criarCard("Salário",item.salario !== undefined ? formatarMoeda(item.salario) : "")}
                  ${criarCard("Valor líquido da rescisão",item.valor_liquido !== undefined ? formatarMoeda(item.valor_liquido) : "")}
                  ${criarCard("FGTS rescisório",item.fgts_rescisorio !== undefined ? formatarMoeda(item.fgts_rescisorio) : "")}
              </div>

          </section>
      `;
  }

  function criarTabelaDesligamento(item) {

      const rows = camposDesligamento.map(field => {

          const value = obterValor(item,field.keys,"");
          const text = formatarValor(value);
          const missing = text === "Não informado";

          return `
              <tr>
                  <td class="survey-question">${escapeHtml(field.label)}</td>
                  <td class="survey-answer ${missing ? "missing" : ""}">
                      ${escapeHtml(text)}
                  </td>
              </tr>
          `;

      }).join("");

      return `
          <section class="detail-section">
              <h3 class="detail-section-title">Entrevista de desligamento</h3>
              <div class="survey-table-wrap">
                  <table class="survey-table">
                      <thead>
                          <tr>
                              <th>INFORMAÇÃO</th>
                              <th>RESPOSTA</th>
                          </tr>
                      </thead>
                      <tbody>${rows}</tbody>
                  </table>
              </div>
          </section>
      `;
  }

  function calcularTempoEmpresa(dataValor) {

      const inicio = obterTimestamp(dataValor);
      if (!inicio) return "Não informado";

      const hoje = new Date();

      let anos = hoje.getFullYear() - inicio.getUTCFullYear();
      let mesesPassados = hoje.getMonth() - inicio.getUTCMonth();

      if (hoje.getDate() < inicio.getUTCDate()) {
          mesesPassados--;
      }

      if (mesesPassados < 0) {
          anos--;
          mesesPassados += 12;
      }

      if (anos < 0) return "Data inválida";

      const partes = [];

      if (anos > 0) {
          partes.push(`${anos} ${anos === 1 ? "ano" : "anos"}`);
      }

      if (mesesPassados > 0) {
          partes.push(`${mesesPassados} ${mesesPassados === 1 ? "mês" : "meses"}`);
      }

      return partes.length ? partes.join(" e ") : "Menos de um mês";
  }

  function abrirFicha(item) {

      const saida = item.tipoMovimentacao === "Desligamento";
      const nome = obterNome(item);
      const departamento = obterDepartamento(item);
      const cargo = obterCargo(item);

      document.getElementById("modalKicker").textContent =
          saida ? "ENTREVISTA DE DESLIGAMENTO" : "FICHA PROFISSIONAL";

      document.getElementById("modalTitle").textContent = nome;

      document.getElementById("modalSubtitle").textContent =
          `${departamento} · ${cargo}`;

      let html = `

          <div class="profile-banner">

              <div class="avatar ${saida ? "" : "hire"}">
                  ${escapeHtml(iniciais(nome))}
              </div>

              <div class="profile-main">
                  <div class="profile-name">${escapeHtml(nome)}</div>
                  <div class="profile-meta">
                      ${escapeHtml(departamento)} · ${escapeHtml(cargo)}
                  </div>
              </div>

              <span class="profile-type ${saida ? "" : "hire"}">
                  ${saida ? "DESLIGAMENTO" : "CONTRATAÇÃO"}
              </span>

          </div>

      `;

      if (saida) {

          if (item.rescisao === true) {
              html += criarSecaoRescisao(item);
          }

          const temEntrevista = Boolean(
              obterValor(item,["Carimbo de data/hora","carimbo_data_hora"],"")
          );

          if (temEntrevista || item.rescisao !== true) {
              html += criarTabelaDesligamento(item);
          }

      } else {

          const admissao = obterDataContratacao(item);

          const cargaHoraria = obterValor(
              item,
              ["carga_horaria","carga horária","jornada"]
          );

          html += `

              <section class="detail-section">

                  <h3 class="detail-section-title">
                      Informações profissionais
                  </h3>

                  <div class="detail-grid">

                      ${criarCard("Nome completo",nome)}
                      ${criarCard("Empresa / Unidade",departamento)}
                      ${criarCard("Cargo",cargo)}
                      ${criarCard("Data de contratação",formatarData(admissao))}
                      ${criarCard("Tempo de empresa",calcularTempoEmpresa(admissao))}

                      ${criarCard(
                          "Carga horária",
                          cargaHoraria !== "Não informado"
                              ? `${cargaHoraria} horas`
                              : "Não informado"
                      )}

                  </div>

              </section>

          `;

      }

      document.getElementById("modalContent").innerHTML = html;
      document.getElementById("detailModal").classList.add("open");
      document.body.style.overflow = "hidden";
  }

  function fecharModal() {
      document.getElementById("detailModal").classList.remove("open");
      document.body.style.overflow = "";
  }

  /* =========================================================
     EVENTOS
  ========================================================= */

  ouvir(document.getElementById("closeModal"), "click",
      fecharModal
  );

  ouvir(document.getElementById("detailModal"), "click",
      event => {
          if (event.target.id === "detailModal") fecharModal();
      }
  );

  ouvir(document, "keydown",event => {
      if (event.key === "Escape") fecharModal();
  });

  ouvir(document.getElementById("searchInput"), "input",
      event => {

          const busca = normalizarTexto(event.target.value);

          renderEmployees(
              todosRegistros.filter(item =>
                  normalizarTexto(obterNome(item)).includes(busca) ||
                  normalizarTexto(obterDepartamento(item)).includes(busca) ||
                  normalizarTexto(obterCargo(item)).includes(busca)
              )
          );

      }
  );

  ouvir(document.getElementById("clearSearch"), "click",
      () => {
          document.getElementById("searchInput").value = "";
          renderEmployees(todosRegistros);
      }
  );

  /* =========================================================
     RELATÓRIO EM PDF
     Monta um layout próprio (fundo claro) com os gráficos
     redesenhados em cores de impressão e a tabela de rescisões.
     A gravação usa o diálogo de impressão ("Salvar como PDF").
  ========================================================= */

  const RP = {ink:"#18181b",muted:"#5f5f6a",grid:"#ececf0",red:"#e8102e",gray:"#9a9aa4"};

  const CORES_RELATORIO = [
      "#e8102e","#2b2b33","#f59aa4","#8a8a96",
      "#a50d22","#c4c4cc","#55555f","#f7c9ce"
  ];

  function graficoParaImagem(config,largura,altura) {

      const canvas = document.createElement("canvas");
      canvas.width = largura;
      canvas.height = altura;
      canvas.style.width = `${largura}px`;
      canvas.style.height = `${altura}px`;
      document.getElementById("printSandbox").appendChild(canvas);

      config.options = {
          responsive:false,
          animation:false,
          devicePixelRatio:2,
          ...config.options
      };

      const chart = new Chart(canvas,config);
      const url = chart.toBase64Image("image/png",1);

      chart.destroy();
      canvas.remove();

      return `<img src="${url}" alt="" style="width:${largura}px">`;
  }

  function escalasRelatorio(extraY = {}) {
      return {
          x:{grid:{display:false},ticks:{color:RP.muted,font:{size:9}}},
          y:{
              beginAtZero:true,
              grid:{color:RP.grid},
              ticks:{color:RP.muted,font:{size:9},precision:0,...extraY}
          }
      };
  }

  const SEM_DADOS = `<div class="rp-empty">Sem dados para este indicador.</div>`;

  function imagemBarras(dados,cor,largura,altura) {

      if (!dados.valores.some(v => v)) return SEM_DADOS;

      const escalas = escalasRelatorio();

      return graficoParaImagem({
          type:"bar",
          data:{labels:dados.labels,datasets:[{data:dados.valores,backgroundColor:cor,borderRadius:3,maxBarThickness:22}]},
          options:{plugins:{legend:{display:false}},scales:escalas}
      },largura,altura);
  }

  function imagemTurnover(largura,altura) {

      const historico = obterHistoricoTurnover();
      if (!historico.some(item => item.turnover !== null)) return SEM_DADOS;

      const dados = {
          labels:historico.map(item => `${meses[item.mes]}/${String(item.ano).slice(-2)}`),
          valores:historico.map(item => item.turnover === null ? null : Number(item.turnover.toFixed(2)))
      };

      return graficoParaImagem({
          type:"line",
          data:{labels:dados.labels,datasets:[{
              data:dados.valores,
              borderColor:RP.red,
              backgroundColor:"rgba(232,16,46,.10)",
              borderWidth:2,
              fill:true,
              tension:.35,
              pointRadius:3,
              pointBackgroundColor:RP.red
          }]},
          options:{
              plugins:{legend:{display:false}},
              scales:escalasRelatorio({precision:undefined,callback:v => `${v}%`})
          }
      },largura,altura);
  }

  function blocoDonut(lista,tamanho = 150) {

      const agrupados = agruparExcedentes(lista || [],CORES_RELATORIO.length);
      const dados = {
          labels:agrupados.map(item => item.label),
          valores:agrupados.map(item => Number(item.total) || 0)
      };
      const total = dados.valores.reduce((s,v) => s + v,0);

      if (!total) return SEM_DADOS;

      const cores = dados.valores.map((_,i) => CORES_RELATORIO[i % CORES_RELATORIO.length]);

      const imagem = graficoParaImagem({
          type:"doughnut",
          data:{labels:dados.labels,datasets:[{data:dados.valores,backgroundColor:cores,borderColor:"#fff",borderWidth:2}]},
          options:{cutout:"60%",plugins:{legend:{display:false},tooltip:{enabled:false}}},
          plugins:[{
              id:"rpCentro",
              afterDatasetsDraw(chart) {
                  const meta = chart.getDatasetMeta(0);
                  if (!meta.data.length) return;
                  const {x,y} = meta.data[0];
                  const ctx = chart.ctx;
                  ctx.save();
                  ctx.textAlign = "center";
                  ctx.textBaseline = "middle";
                  ctx.fillStyle = RP.ink;
                  ctx.font = "800 20px Archivo, sans-serif";
                  ctx.fillText(String(total),x,y - 6);
                  ctx.fillStyle = RP.muted;
                  ctx.font = "600 9px Archivo, sans-serif";
                  ctx.fillText(total === 1 ? "resposta" : "respostas",x,y + 11);
                  ctx.restore();
              }
          }]
      },tamanho,tamanho);

      const linhas = dados.labels.map((label,i) => `
          <tr>
              <td><span class="rp-dot" style="background:${cores[i]}"></span>${escapeHtml(label)}</td>
              <td class="num">${dados.valores[i]}</td>
              <td class="num">${(dados.valores[i] / total * 100).toFixed(1).replace(".",",")}%</td>
          </tr>
      `).join("");

      return `<div class="rp-donut">${imagem}<table class="rp-legend">${linhas}</table></div>`;
  }

  function cartaoRelatorio(titulo,descricao,conteudo,largo = false) {
      return {
          largo,
          html:`
              <figure class="rp-card">
                  <figcaption><strong>${escapeHtml(titulo)}</strong><span>${escapeHtml(descricao)}</span></figcaption>
                  ${conteudo}
              </figure>
          `
      };
  }

  /* Cartões largos ocupam uma linha inteira; os demais vão em pares.
     Linhas em bloco permitem que a quebra de página nunca corte um cartão. */
  function linhasRelatorio(cartoes) {

      const linhas = [];
      let par = [];

      cartoes.forEach(cartao => {
          if (cartao.largo) {
              if (par.length) { linhas.push(par); par = []; }
              linhas.push([cartao]);
              return;
          }
          par.push(cartao);
          if (par.length === 2) { linhas.push(par); par = []; }
      });

      if (par.length) linhas.push(par);

      return linhas.map(linha => `
          <div class="rp-row">
              ${linha.map(c => c.html).join("")}
              ${linha.length === 1 && !linha[0].largo ? `<div style="flex:1 1 0"></div>` : ""}
          </div>
      `).join("");
  }

  function rotuloPeriodoRescisoes() {

      const hoje = new Date();

      if (mesRescisoes) {
          const [ano,mes] = mesRescisoes.split("-").map(Number);
          return `${meses[mes]}/${ano}`;
      }

      if (abaRescisoes === "mes") return `Mês atual (${meses[hoje.getMonth()]}/${hoje.getFullYear()})`;
      if (abaRescisoes === "ano") return `Ano de ${hoje.getFullYear()}`;
      return "Todo o período";
  }

  function secaoRescisoesRelatorio() {

      const lista = rescisoesAtuais;
      const liquido = lista.reduce((s,i) => s + (Number(i.valor_liquido) || 0),0);
      const fgts = lista.reduce((s,i) => s + (Number(i.fgts_rescisorio) || 0),0);

      const linhas = lista.length
          ? lista.map(item => `
              <tr>
                  <td><strong>${escapeHtml(obterNome(item))}</strong></td>
                  <td>${escapeHtml(obterValor(item,["empresa"],"—"))}<small>${escapeHtml(obterValor(item,["departamento_oficial","departamento"],""))}</small></td>
                  <td>${escapeHtml(formatarData(item.data_admissao))}</td>
                  <td>${escapeHtml(formatarData(item.data_desligamento))}</td>
                  <td>${escapeHtml(obterValor(item,["motivo_rescisao"],"—"))}</td>
                  <td class="num">${escapeHtml(formatarMoeda(item.fgts_rescisorio))}</td>
                  <td class="num"><strong>${escapeHtml(formatarMoeda(item.valor_liquido))}</strong></td>
              </tr>
          `).join("")
          : `<tr><td colspan="7" class="rp-empty">Nenhuma rescisão registrada neste período.</td></tr>`;

      return `
          <section class="rp-section rp-break">
              <h2><span>02</span> Rescisões calculadas</h2>
              <p class="rp-period">Período: <strong>${escapeHtml(rotuloPeriodoRescisoes())}</strong> · fonte: folha de pagamento</p>

              <div class="rp-stats">
                  <div class="rp-stat"><span>Rescisões</span><strong>${lista.length}</strong></div>
                  <div class="rp-stat"><span>Total líquido pago</span><strong>${formatarMoeda(liquido)}</strong></div>
                  <div class="rp-stat"><span>FGTS rescisório</span><strong>${formatarMoeda(fgts)}</strong></div>
              </div>

              <table class="rp-table">
                  <thead>
                      <tr>
                          <th>COLABORADOR</th><th>EMPRESA / DEPTO</th><th>ADMISSÃO</th>
                          <th>DEMISSÃO</th><th>MOTIVO</th><th class="num">FGTS</th><th class="num">LÍQUIDO</th>
                      </tr>
                  </thead>
                  <tbody>${linhas}</tbody>
                  ${lista.length ? `
                  <tfoot>
                      <tr>
                          <td colspan="5">Total (${lista.length} ${lista.length === 1 ? "rescisão" : "rescisões"})</td>
                          <td class="num">${formatarMoeda(fgts)}</td>
                          <td class="num">${formatarMoeda(liquido)}</td>
                      </tr>
                  </tfoot>` : ""}
              </table>
          </section>
      `;
  }

  function montarRelatorioHtml() {

      const agora = new Date();
      const [anoRef,mesRef] = chaveMesAnterior().split("-").map(Number);

      const serie = serieMensal();
      const saidas = dadosSaidas();

      const comparacao = [
          {label:"Desligamentos",total:desligamentos.length},
          {label:"Contratações",total:contratacoes.length}
      ];

      const avaliacoes = camposAvaliacoes.map(config => {

          const resultado = calcularDistribuicaoNotas(desligamentos,config.keys);
          const media = resultado.media !== null
              ? resultado.media.toFixed(2).replace(".",",")
              : "—";

          return cartaoRelatorio(
              config.titulo,
              `Distribuição das notas de 1 a 5 · ${resultado.total} ${resultado.total === 1 ? "resposta" : "respostas"}`,
              imagemBarras(
                  {labels:["1","2","3","4","5"],valores:[1,2,3,4,5].map(n => resultado.distribuicao[n])},
                  RP.red,320,140
              ) +
              `<div class="rp-media"><span>Média das avaliações</span><strong>${media}</strong></div>`
          );

      });

      return `
          <header class="rp-head">
              <div>
                  <div class="rp-brand">Motomar · Recursos Humanos</div>
                  <h1>Relatório de turnover</h1>
                  <p>Gerado em ${agora.toLocaleDateString("pt-BR")} às ${agora.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</p>
              </div>
              <div class="rp-ref">Mês de referência<strong>${meses[mesRef]}/${anoRef}</strong></div>
          </header>
          <div class="rp-bar"></div>

          <section class="rp-section">
              <h2><span>01</span> Indicadores</h2>
              ${linhasRelatorio([
                  cartaoRelatorio("Evolução do turnover","Taxa mensal de rotatividade · últimos 12 meses",imagemTurnover(680,170),true),
                  cartaoRelatorio("Histórico de desligamentos","Quantidade por mês",imagemBarras({labels:serie.labels,valores:serie.saidas},RP.red,320,150)),
                  cartaoRelatorio("Histórico de contratações","Quantidade de admissões por mês",imagemBarras({labels:serie.labels,valores:serie.entradas},"#3a3a42",320,150)),
                  cartaoRelatorio("Movimentações registradas","Desligamentos x contratações",blocoDonut(comparacao,130)),
                  cartaoRelatorio("Tipos de desligamento","Distribuição dos tipos registrados",blocoDonut(saidas.tipo,130)),
                  cartaoRelatorio("Saídas por cargo","Desligamentos agrupados por cargo",blocoDonut(saidas.cargo,150),true),
                  cartaoRelatorio("Motivos de saída","Motivos informados pelos colaboradores",blocoDonut(saidas.motivo,130)),
                  cartaoRelatorio("Relatos de assédio","Respostas registradas na entrevista (não representam investigação)",blocoDonut(dadosAssedio(),130)),
                  ...avaliacoes
              ])}
          </section>

          ${secaoRescisoesRelatorio()}

          <footer class="rp-footer">
              <span>Motomar · Sistema interno de RH</span>
              <span>Documento confidencial — uso interno</span>
          </footer>
      `;
  }

  function definirCarregando(botao,carregando,texto) {
      botao.disabled = carregando;
      botao.querySelector("span").textContent = texto;
  }

  async function imprimirRelatorio() {

      const relatorio = document.getElementById("printReport");
      relatorio.innerHTML = `<div class="rp-doc">${montarRelatorioHtml()}</div>`;

      await Promise.all(
          Array.from(relatorio.querySelectorAll("img")).map(img => img.decode().catch(() => {}))
      );

      window.print();
  }

  async function baixarRelatorioPdf() {

      const botao = document.getElementById("exportPdf");

      let html2pdf;

      try {
          html2pdf = await carregarHtml2pdf();
      } catch(error) {
          console.error("Erro ao carregar o gerador de PDF:",error);
          alert("Não foi possível carregar o gerador de PDF. Verifique a conexão e tente novamente.");
          return;
      }

      definirCarregando(botao,true,"Gerando PDF...");

      try {

          /* O documento precisa estar no DOM com as imagens já carregadas,
             senão a altura é medida errada e o PDF sai cortado. */
          const documento = document.createElement("div");
          documento.className = "rp-doc";
          documento.style.width = "100%";
          documento.innerHTML = montarRelatorioHtml();
          document.getElementById("printSandbox").appendChild(documento);

          await Promise.all(
              Array.from(documento.querySelectorAll("img")).map(img => img.decode().catch(() => {}))
          );

          const [ano,mes] = chaveMesAnterior().split("-").map(Number);

          try {
              await html2pdf()
                  .set({
                      margin:[10,12,10,12],
                      filename:`relatorio-turnover-${ano}-${String(mes + 1).padStart(2,"0")}.pdf`,
                      image:{type:"jpeg",quality:.97},
                      html2canvas:{scale:2,backgroundColor:"#ffffff",scrollX:0,scrollY:0,windowWidth:document.documentElement.clientWidth},
                      jsPDF:{unit:"mm",format:"a4",orientation:"portrait"},
                      pagebreak:{mode:["css","legacy"],before:".rp-break",avoid:[".rp-row",".rp-stats",".rp-table tr",".rp-head"]}
                  })
                  .from(documento)
                  .save();
          } finally {
              documento.remove();
          }

      } catch(error) {

          console.error("Erro ao gerar PDF:",error);
          alert("Não foi possível gerar o PDF. Veja o console para mais detalhes.");

      } finally {
          definirCarregando(botao,false,"Exportar PDF");
      }
  }

  ouvir(window, "afterprint",() => {
      document.getElementById("printReport").innerHTML = "";
  });

  ouvir(document.getElementById("printReportButton"), "click",imprimirRelatorio);
  ouvir(document.getElementById("exportPdf"), "click",baixarRelatorioPdf);

  /* =========================================================
     INICIALIZAÇÃO
  ========================================================= */


  buscarDados();


  return () => {
    controlador.abort();
    document.querySelectorAll("canvas").forEach((canvas) => Chart.getChart(canvas)?.destroy());
  };
}
