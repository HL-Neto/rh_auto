# Migração Next.js + Vercel — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Substituir o app Flask (Python) + HTML/Jinja por um único app Next.js em JavaScript, publicável na Vercel, mantendo Firebase, funcionalidades, URLs e visual.

**Architecture:** Next.js 16 (App Router, JS) na raiz do repositório. Páginas são componentes React; a API são Route Handlers. Lógica de servidor em `lib/` (Firestore via firebase-admin, Gemini via Vercel AI SDK, OAuth Google via fetch + sessão iron-session, Gmail REST).

**Tech Stack:** next 16, react 19, firebase-admin 14, ai 7 + @ai-sdk/google 4, zod 4, iron-session 9, pdf-lib 1.17, unpdf 3, chart.js 4, lucide, html2pdf.js, vitest.

**Spec:** `docs/superpowers/specs/2026-12-11-migracao-next-vercel-design.md`

## Global Constraints

- JavaScript (`.js`/`.jsx`), sem TypeScript.
- Firestore: coleções `vendedores`, `curriculos`, `desligamento`, `contratacoes`; formato dos documentos inalterado.
- Modelo de IA: `gemini-3.5-flash-lite`; chave em `GEMINI_API_KEY`.
- Variáveis: `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT` (JSON ou base64; local aceita `FIREBASE_CREDENTIALS_PATH`), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET` (≥32 chars), `APP_BASE_URL`.
- Regra de bônus: se `motos >= meta`, bônus = `vendas_card*15 + vendas_other*30`; senão 0.
- Rotas de IA/Gmail: `export const maxDuration = 300`.
- Limite de envio de PDFs de vendas: 4 MB no total (validar no navegador e no servidor).
- Testes NÃO gravam no Firestore de produção; verificação local só com leituras.
- Textos de interface em português, idênticos aos atuais.

## Review Focus

1. Sessão Google expirada no meio do uso → API responde 401 `{login_required:true}` e a tela manda para `/login-google?next=/curriculo` (teste em `lib/google/sessao.test.js`).
2. `next` malicioso no login (`//evil.com`, `https://evil.com`) → cai em `/curriculo` (teste em `lib/google/oauth.test.js`).
3. E-mail sem PDF, com PDF aninhado em multipart, ou com imagem de assinatura → só PDFs entram (teste em `lib/gmail/anexos.test.js`).
4. PDFs de vendas acima de 4 MB ou arquivo não-PDF → erro 413/400 com mensagem clara, sem chamar a IA (teste em `lib/bonus/arquivos.test.js`).
5. Vendedor com campos ausentes/nulos no Firestore → listagem e PDF mostram 0/"Não informado", sem quebrar (teste em `lib/bonus/relatorio.test.js`).

---

## Estrutura de arquivos

```
app/
  layout.js                 # <html>, link da fonte Archivo, metadata
  page.js + bonus.css       # "/" Bônus (client component)
  cadastro/page.js + .css   # "/cadastro"
  curriculo/page.js + .css  # "/curriculo" (server: checa sessão) + CurriculoApp.jsx (client)
  desligamento/page.js + .css + DesligamentoApp.jsx + dashboard.js
  login-erro/page.js + .css
  login-google/route.js  oauth2callback/route.js  logout-google/route.js
  exportar-pdf/route.js  push/route.js  buscar-curriculos/route.js  analise/route.js
  curriculo/[id]/pdf/route.js
  api/vendedores/route.js  api/comando/route.js  api/processar-pdfs/route.js
  api/desligamentos/route.js  api/contratacoes/route.js  api/sessao/route.js
components/Sidebar.jsx  components/Toast.jsx  components/LoadingOverlay.jsx
lib/firebase.js
lib/bonus/calculo.js  lib/bonus/vendedores.js  lib/bonus/relatorio.js  lib/bonus/arquivos.js
lib/ia/modelo.js  lib/ia/ferramentas.js  lib/ia/bonus.js  lib/ia/comando.js  lib/ia/curriculo.js  lib/ia/prompts.js
lib/google/oauth.js  lib/google/sessao.js
lib/gmail/cliente.js  lib/gmail/anexos.js  lib/gmail/curriculos.js
lib/rh/registros.js
public/static/motomar_rh.svg
```

Navegação entre as 4 telas usa `<a href>` (recarga completa), porque o CSS de cada tela é o CSS original da página e tem seletores iguais com regras diferentes entre telas; carregar uma tela por vez evita conflito.

---

### Task 1: Projeto Next + Firebase + bônus (regras e dados)

**Files:**
- Create: `package.json` (substitui o atual), `next.config.mjs`, `jsconfig.json` (`@/*` → raiz), `vitest.config.mjs`, `.env.example`, `.gitignore` (acrescenta `.next/`, `.vercel`, `.env*.local`)
- Create: `lib/firebase.js`, `lib/bonus/calculo.js`, `lib/bonus/vendedores.js`
- Test: `lib/bonus/calculo.test.js`

**Interfaces:**
- Produces: `db()` → Firestore (inicializa uma vez). `calcularBonus({meta,motos,vendas_card,vendas_other}) → number`. `listarVendedores(nome) → Promise<Vendedor[]>` (`"all"` = todos; `Vendedor` = dados do doc + `id`). `adicionarVendedor(dados) → Promise<string>` (id). `editarVendedor(nome, mudancas) → Promise<number>` (atualizados; bônus recalculado sobre doc existente + mudanças, ignorando valores `null`/`""`). `excluirVendedor(nome) → Promise<number>`. `numero(v) → number` (inteiro; inválido → 0).

- [ ] **Step 1:** `npx create-next-app@latest` em pasta temporária (JS, App Router, sem Tailwind, sem src) e copiar a configuração para a raiz; instalar dependências do Tech Stack.
- [ ] **Step 2: teste que falha** — `calculo.test.js`: `calcularBonus({meta:10,motos:10,vendas_card:4,vendas_other:6}) === 240`; `motos:9` → `0`; campos ausentes → `0`; strings numéricas (`"10"`) tratadas como números.
- [ ] **Step 3:** `npx vitest run lib/bonus` → FAIL.
- [ ] **Step 4:** implementar `calculo.js`, `firebase.js` (credencial de `FIREBASE_SERVICE_ACCOUNT` em JSON ou base64; senão lê o arquivo de `FIREBASE_CREDENTIALS_PATH`), `vendedores.js`.
- [ ] **Step 5:** `npx vitest run` → PASS; `node --env-file=.env -e` lendo `listarVendedores("all")` retorna array (só leitura).
- [ ] **Step 6:** commit.

### Task 2: PDF do relatório + API de vendedores

**Files:**
- Create: `lib/bonus/relatorio.js`, `app/exportar-pdf/route.js`, `app/api/vendedores/route.js`
- Test: `lib/bonus/relatorio.test.js`

**Interfaces:**
- Consumes: `listarVendedores`, `adicionarVendedor`, `numero` (Task 1).
- Produces: `gerarRelatorioPdf(vendedores, agora = new Date()) → Promise<Uint8Array>`. `GET /api/vendedores?nome=` → `{vendedores}` (sem `nome` = todos). `POST /api/vendedores` (JSON `{nome,tipo,meta,motos,pops,vendas_card,vendas_other}`) → 201 `{vendedores}` do nome cadastrado; 400 se nome/tipo vazios ou tipo fora de `interno|online|externo`.

- [ ] **Step 1: teste que falha** — `relatorio.test.js`: PDF começa com `%PDF`; vendedores com bônus 0 são omitidos; 40 vendedores geram ≥2 páginas (`PDFDocument.load(...).getPageCount() >= 2`); vendedor `{nome:"Ana"}` sem outros campos não lança erro.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** implementar com pdf-lib, A4 paisagem, mesmo layout do `fpdf2` (faixa preta 32mm com "MOTOMAR"/"GESTAO DE VENDEDORES"/"Emitido em", título, totais, cabeçalho vermelho `rgb(220,30,30)`, colunas VENDEDOR 75/TIPO 35/META 25/MOTOS 30/CARTAO 30/OUTRAS 30/BONUS 35 mm, quebra de página em y>185mm repetindo cabeçalho, rodapé "Motomar - Relatorio de vendedores"). Fonte Helvetica; valores `R$ 1,234.56` como no Python.
- [ ] **Step 4:** rotas; `exportar-pdf` responde `application/pdf` com `Content-Disposition: attachment; filename="relatorio_vendedores.pdf"`.
- [ ] **Step 5:** testes PASS; commit.

### Task 3: IA — agentes de bônus e de comandos

**Files:**
- Create: `lib/ia/modelo.js`, `lib/ia/prompts.js` (prompts copiados literalmente de `BACK/llm/llm.py`), `lib/ia/ferramentas.js`, `lib/ia/bonus.js`, `lib/ia/comando.js`, `lib/bonus/arquivos.js`, `app/api/comando/route.js`, `app/api/processar-pdfs/route.js`
- Test: `lib/bonus/arquivos.test.js`

**Interfaces:**
- Consumes: funções de `vendedores.js` (Task 1).
- Produces: `modelo()` (Gemini via `createGoogleGenerativeAI({apiKey: process.env.GEMINI_API_KEY})`). `ferramentasVendedores({excluir:boolean})` → tools `add_UserTool`, `get_userTool`, `edit_Usertool`, `delete_Usertool` (este só se `excluir`), schemas zod com os mesmos campos do Python. `processarComando(texto) → Promise<string>`. `processarPdfsBonus(arquivos: {nome, bytes:Uint8Array}[]) → Promise<string>`. `categoriaDoPdf(nome) → "metas"|"vendas"|"outros"`. `validarArquivos(files: File[]) → {ok:true, arquivos} | {ok:false, status, mensagem}` (limite 4 MB = `4*1024*1024`).
- `POST /api/comando` JSON `{comando}` → `{resultado, vendedores}`. `POST /api/processar-pdfs` multipart `arquivos` → `{resultado, vendedores}`; 400 sem arquivos/não-PDF; 413 acima de 4 MB.

- [ ] **Step 1: teste que falha** — `arquivos.test.js`: `categoriaDoPdf("VENDAS DE MOTOS POR EQUIPES - nov.pdf") === "metas"`; `"Comissoes a pagar.pdf"` → `"vendas"`; `"comissoes pagamento.pdf"` → `"vendas"`; `"outro.pdf"` → `"outros"`; `validarArquivos([])` → status 400; arquivo `.txt` → 400; dois PDFs somando 5 MB → 413.
- [ ] **Step 2:** rodar → FAIL; implementar `arquivos.js`; PASS.
- [ ] **Step 3:** implementar agentes com `generateText` + tools + limite de passos (25). Bônus: mensagem do usuário com, para cada PDF, um texto `Arquivo: <nome> (categoria: <categoria>)` seguido de parte `file` com `mediaType: "application/pdf"`. Conferir a API exata do `ai@7` em `node_modules/ai` antes de escrever.
- [ ] **Step 4:** rotas com `maxDuration = 300`; erros → `{success:false,message}` 500 + `console.error`.
- [ ] **Step 5:** commit.

### Task 4: Login Google e sessão

**Files:**
- Create: `lib/google/oauth.js`, `lib/google/sessao.js`, `app/login-google/route.js`, `app/oauth2callback/route.js`, `app/logout-google/route.js`, `app/api/sessao/route.js`
- Test: `lib/google/oauth.test.js`, `lib/google/sessao.test.js`

**Interfaces:**
- Produces: `destinoSeguro(next) → string` (só caminhos que começam com `/` e não com `//`; senão `/curriculo`). `baseUrl() → string` (`APP_BASE_URL` → `https://${VERCEL_PROJECT_PRODUCTION_URL}` → `http://localhost:3000`, sem `/` final). `urlDeLogin({redirectUri,state,codeChallenge}) → string`. `trocarCodigo({code,codeVerifier,redirectUri}) → Promise<{access_token,refresh_token,expires_in}>`. `renovarToken(refreshToken) → Promise<{access_token,expires_in}>`. `obterSessao() → Promise<IronSession>` (cookie `motomar_sessao`, HttpOnly, SameSite=Lax, Secure em https, 7 dias). `tokenValido(sessao, agora=Date.now()) → string|null` (válido se `expiry - 60s > agora`). `obterAccessToken(sessao) → Promise<string|null>` (renova e salva; falha → limpa sessão e retorna null). `usuarioDaSessao(sessao) → {email,nome,foto}|null` (logado se tem `refresh_token` ou token válido).
- Fluxo igual ao Python: escopos `openid`, `userinfo.email`, `userinfo.profile`, `gmail.readonly`; `access_type=offline`, `include_granted_scopes=true`, `prompt=select_account`, PKCE S256, `state` conferido no retorno. Endereço diferente do oficial: host local → redireciona para `baseUrl()/login-google?next=`; outro host → `/login-erro?motivo=endereco`. Erro do Google → `/login-erro?motivo=cancelado`; falha na troca → `/login-erro?motivo=falha`.

- [ ] **Step 1: testes que falham** — `destinoSeguro("//evil.com") === "/curriculo"`, `"https://evil.com"` → `/curriculo`, `"/curriculo"` → igual; `urlDeLogin` contém `code_challenge_method=S256`, `access_type=offline`, `prompt=select_account` e os 4 escopos; `tokenValido({token:{token:"a",expiry:agora+120000}})==="a"`; expirado → `null`; `usuarioDaSessao` com só `refresh_token` → usuário; sessão vazia → `null`.
- [ ] **Step 2:** FAIL → implementar → PASS.
- [ ] **Step 3:** commit.

### Task 5: Gmail + currículos (API)

**Files:**
- Create: `lib/gmail/cliente.js`, `lib/gmail/anexos.js`, `lib/gmail/curriculos.js`, `lib/ia/curriculo.js`, `app/push/route.js`, `app/buscar-curriculos/route.js`, `app/curriculo/[id]/pdf/route.js`, `app/analise/route.js`
- Test: `lib/gmail/anexos.test.js`

**Interfaces:**
- Consumes: `obterSessao`, `obterAccessToken` (Task 4); `db()` (Task 1); `modelo()`, `prompts.js` (Task 3).
- Produces: `ASSUNTOS_CURRICULO` (lista literal do Python). `ehAssuntoDeCurriculo(assunto) → boolean` (case-insensitive, substring). `cabecalho(headers, nome) → string`. `encontrarPdfs(payload) → {attachmentId, filename}[]` (busca em largura; PDF = nome `.pdf` ou mime `application/pdf`). `decodificarBase64Url(s) → Uint8Array`. `gmailGet(accessToken, caminho) → Promise<json>` (lança `ErroGmail` com `.status`). `importarCurriculos(accessToken, quantidade, importadoPor) → Promise<{quantidade, resultado:{salvos}}>` (concorrência 5; 1º PDF de cada e-mail; texto via unpdf `extractText(..., {mergePages:true})`; grava `curriculos/<messageId>` no formato atual). `listarCurriculos() → Promise<doc[]>` (limite 10, como hoje). `obterCurriculo(id) → Promise<doc|null>`. `baixarPdfCurriculo(accessToken, messageId) → Promise<{bytes, nome}|null>`. `analisarCurriculo(id) → Promise<{candidato_id, remetente, analise} | {erro}>`.
- Respostas JSON idênticas às de `BACK/api/app.py` (`/push`, `/buscar-curriculos`, `/curriculo/<id>/pdf`, `/analise`), incluindo 401 `{success:false, login_required:true, message:"Sua sessão do Google expirou. Entre novamente."}` e o 404 com "Ele foi importado por …".

- [ ] **Step 1: testes que falham** — `ehAssuntoDeCurriculo("Envio de CURRÍCULO")===true`, `"Promoção"`→false; `encontrarPdfs` em payload multipart aninhado com `image/png` + `application/pdf` retorna só o PDF; payload sem partes → `[]`; `decodificarBase64Url("JVBERi0")` começa com bytes `%PDF`.
- [ ] **Step 2:** FAIL → implementar → PASS.
- [ ] **Step 3:** rotas com `maxDuration = 300`; commit.

### Task 6: Telas de bônus, cadastro e erro de login

**Files:**
- Create: `app/layout.js`, `app/page.js`, `app/bonus.css`, `app/cadastro/page.js`, `app/cadastro/cadastro.css`, `app/login-erro/page.js`, `app/login-erro/login-erro.css`, `components/Sidebar.jsx`, `components/Toast.jsx`, `components/LoadingOverlay.jsx`, `public/static/motomar_rh.svg`
- Consumes: APIs das Tasks 2 e 3.

**Interfaces:**
- `Sidebar({ativo})` com `ativo ∈ "bonus"|"cadastro"|"curriculo"|"desligamento"`; mesmo SVG/ícones do HTML.
- `/` lê `?nome=` (vindo do cadastro) e mostra esse vendedor; busca, comando IA (com os 3 exemplos), processamento de PDFs em um passo (seleção + botão "Processar PDFs"), exportar (`/exportar-pdf`), toasts e overlay de loading com os mesmos textos.
- `/cadastro` envia `POST /api/vendedores` e redireciona para `/?nome=<nome>`.
- `/login-erro?motivo=cancelado|falha|endereco` com as mensagens do Python.

- [ ] **Step 1:** extrair o `<style>` de cada HTML para o `.css` da tela (script que copia literalmente); a fonte fica no `<link>` do Google Fonts em `layout.js`.
- [ ] **Step 2:** converter o markup para JSX mantendo classes/estrutura.
- [ ] **Step 3:** `npm run build` sem erros; `npm run dev` e abrir `/`, `/cadastro`, `/login-erro?motivo=cancelado`: visual igual ao HTML antigo; listagem "all" mostra dados reais (leitura).
- [ ] **Step 4:** commit.

### Task 7: Tela de currículos

**Files:**
- Create: `app/curriculo/page.js` (server: `usuarioDaSessao`; sem login → `redirect("/login-google?next=/curriculo")`), `app/curriculo/CurriculoApp.jsx` (client), `app/curriculo/curriculo.css`, `lib/curriculo/analise.js` (funções puras do script antigo: `separarAnalise`, `normalizarTitulo`, `getScore`)
- Test: `lib/curriculo/analise.test.js`

- [ ] **Step 1: teste que falha** — `separarAnalise` de um texto com os títulos `EMAIL DO CANDIDATO:` … `PRÓXIMA ETAPA:` devolve as seções na ordem; `getScore("COMPATIBILIDADE:\n82/100")` → 82 (comportamento atual do script copiado).
- [ ] **Step 2:** FAIL → portar funções → PASS.
- [ ] **Step 3:** portar o resto da tela como React (importar, listar, baixar PDF, analisar, histórico, indicadores, "Trocar conta" → `/logout-google`); 401 com `login_required` → `location.href = "/login-google?next=/curriculo"`.
- [ ] **Step 4:** build; commit.

### Task 8: Tela de desligamentos (TurnOver)

**Files:**
- Create: `lib/rh/registros.js` (`listarDesligamentos()`, `listarContratacoes()`; Timestamp → ISO), `app/api/desligamentos/route.js`, `app/api/contratacoes/route.js`, `app/desligamento/page.js`, `DesligamentoApp.jsx`, `dashboard.js`, `desligamento.css`

**Decisão:** o script do painel (~2.500 linhas de lógica imperativa, gráficos e relatório) é portado como módulo ES `dashboard.js` com `iniciarDashboard(raiz) → () => void` (limpeza), montado no `useEffect` do `DesligamentoApp`. Mudanças no código: `Chart` de `chart.js/auto`, `html2pdf.js` por `import()` dinâmico, ícones por `createIcons` do pacote `lucide`, todos os `addEventListener` recebem `{signal}` de um `AbortController` abortado na limpeza, e a limpeza destrói os gráficos. Reescrever em componentes React seria uma reescrita grande com alto risco de regressão num painel que já funciona.

- [ ] **Step 1:** rotas de API; `curl /api/desligamentos` local → `{success:true, quantidade, desligamentos}`.
- [ ] **Step 2:** markup → JSX; script → `dashboard.js`.
- [ ] **Step 3:** abrir `/desligamento` no dev: KPIs, gráficos, filtros, modal, busca, imprimir e exportar PDF funcionando; sem erro no console; recarregar em StrictMode não duplica nada.
- [ ] **Step 4:** commit.

### Task 9: Remover Python, documentar deploy

**Files:**
- Delete: `BACK/`, `FRONT/`, `main.py`, `requirements.txt`
- Create: `README.md` (rodar local, variáveis, deploy na Vercel, URI de retorno no Google Cloud, como gerar `FIREBASE_SERVICE_ACCOUNT` em base64)

- [ ] **Step 1:** `git rm` dos arquivos Python/HTML; `grep -r "python\|flask" --include=*.js` sem ocorrências relevantes.
- [ ] **Step 2:** `npx vitest run` PASS; `npm run build` PASS.
- [ ] **Step 3:** commit.
