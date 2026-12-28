# Redesign branco e vermelho: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refazer do zero a aparência das telas do RH em branco e vermelho, com fontes finas e animações discretas, sem mudar rotas, formulários, comportamento nem o back.

**Architecture:** Uma base comum em `FRONT/static/` (`rh-base.css` com variáveis e componentes compartilhados, e `rh-base.js` com a paleta, a entrada suave dos blocos e a contagem dos números). Cada tela troca o próprio bloco `<style>` por um bloco novo e enxuto, que só cobre o que é dela. A marcação ganha apenas atributos de animação e ícones finos. O JavaScript das telas só muda no TurnOver, e só nas cores dos gráficos. Um verificador com Playwright confere cada tela num servidor de pré-visualização que simula a sessão do Portal.

**Tech Stack:** Flask + Jinja (sem mudanças), HTML/CSS/JS puro, Chart.js, Lucide e html2pdf (os mesmos CDNs), Google Fonts (Inter e Jost), Python Playwright usando o Chrome instalado (só para verificar), `node:test` (Node 26) para os testes do `rh-base.js`.

**Spec:** `docs/superpowers/specs/2026-12-28-redesign-branco-vermelho-design.md`

## Global Constraints

- Rotas, `action`/`method`/`enctype` dos formulários, `name` dos campos, `id`s, expressões Jinja e `<script src>` externos continuam iguais. O `dev/contrato.py --checar` garante isso.
- O JavaScript inline de `index.html`, `cadastro.html`, `curriculo.html` e `login_erro.html` fica byte a byte igual. No `desligamento.html`, só as edições da Task 7.
- Nada muda em `BACK/` nem em `main.py`: `git diff --stat main -- BACK main.py` vazio.
- Fontes, em todas as telas: `<link rel="preconnect" href="https://fonts.googleapis.com">`, `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`, `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Jost:wght@200;300;400;500&display=swap" rel="stylesheet">`. A Archivo sai de todo o `FRONT/`.
- Jost 300 (números grandes em 200–300) para títulos e números grandes. Inter 400 para texto, 300 para texto de apoio e 500 para rótulos e botões. Rótulos em caixa alta: Inter 500, 11px, `letter-spacing: .14em`.
- Variáveis (em `rh-base.css`, `:root`): `--rh-vermelho:#E8232A` (logo, linhas, preenchimentos, texto ≥ 18px), `--rh-vermelho-forte:#D91F26` (fundo do botão principal), `--rh-vermelho-escuro:#B9191F` (hover do botão), `--rh-vermelho-texto:#C81E24` (texto vermelho < 18px), `--rh-vermelho-suave:#FDEEEE` (fundo do item ativo, selos), `--rh-tinta:#16161A`, `--rh-tinta-2:#3F3F46`, `--rh-apagado:#71717A`, `--rh-linha:#ECECEF`, `--rh-linha-forte:#DCDCE0`, `--rh-fundo:#FFFFFF`, `--rh-fundo-suave:#FAFAFB`, `--rh-sucesso:#15803D`, `--rh-raio:12px` (cartões), `--rh-raio-controle:8px`, `--rh-sombra-hover:0 8px 28px rgba(22,22,26,.06)`, `--rh-sombra-modal:0 24px 64px rgba(22,22,26,.16)`, `--rh-ease:cubic-bezier(.2,.7,.2,1)`, `--rh-menu-largura:264px`.
- Cinza de texto nunca mais claro que `#71717A`. Texto vermelho abaixo de 18px usa `--rh-vermelho-texto`. Botão principal: fundo `--rh-vermelho-forte` com texto branco.
- Fundo branco, linhas de 1px e nenhuma sombra em repouso. A sombra aparece só no hover (`--rh-sombra-hover`) e nos sobrepostos (modal, avisos).
- Toda animação respeita `prefers-reduced-motion: reduce`, e sem JavaScript todo o conteúdo fica visível.
- Nenhum `[data-rh-revelar]` pode conter `.modal-overlay`, `.loading-screen`, `.toast-container`, `#printReport` ou `#printSandbox`, porque o `transform` quebraria o `position: fixed`.
- O verificador nunca envia `/cadastrar`, `/upload-pdf`, `/processar-pdfs` nem `/llm`, e nunca clica em "Analisar" (`/analise`). O único formulário que ele envia é o `/buscar`.
- Os textos visíveis das telas ficam como estão.
- Commits num branch novo `redesign-branco-vermelho`, um por tarefa, sem push.

## Review Focus

1. **Blocos Jinja que só aparecem com dados** (`{% if resultado %}` e a lista de vendedores da tela Bônus) precisam estar no estilo novo. Teste: rota de pré-visualização `bonus-resultado` (Task 1) verificada na Task 3.
2. **Nomes e e-mails longos** (por exemplo "GEOVANI KLINSMANN GUIMARAES CARNEIRO", ou e-mail de 40+ caracteres no bloco da conta) quebram linha sem empurrar a página para o lado no celular. Teste: o usuário falso da pré-visualização tem nome e e-mail longos, e há checagem de rolagem horizontal a 390px em todas as rotas.
3. **Sobrepostos dentro de bloco animado**: o modal do TurnOver precisa abrir centralizado na tela. Teste: checagem estática da regra acima e caixa do `#detailModal` dentro da viewport (Task 6).
4. **Falha da API** (Firestore fora do ar): as mensagens de erro e de vazio precisam ficar legíveis. Teste: rotas `turnover-erro` (Task 6) e `curriculo-erro` (Task 5), com as APIs interceptadas devolvendo 500.
5. **Filtros trocados rápido**: a contagem animada não pode terminar num número errado. Teste: clicar nas abas de rescisões em sequência rápida e conferir que todo `[data-rh-contar]` termina igual a `data-rh-alvo` e que `#rescisoesQtd` bate com as linhas da tabela (Task 7).

---

## Arquivos

- Criar `dev/requirements-dev.txt`: `playwright>=1.45`.
- Criar `dev/preview.py`: servidor local de pré-visualização (porta 2001) com a sessão do Portal e um usuário do Google simulados.
- Criar `dev/contrato.py` e `dev/contrato.json` (gerado): o contrato de cada tela, ou seja, o que não pode mudar.
- Criar `dev/verificar_telas.py`: o verificador com Playwright, que tira capturas em `dev/capturas/`.
- Criar `dev/test_rh_base.mjs`: testes do `rh-base.js`.
- Criar `FRONT/static/rh-base.css` e `FRONT/static/rh-base.js`.
- Reescrever `FRONT/static/conta-logada.css`.
- Modificar `FRONT/login_erro.html`, `FRONT/index.html`, `FRONT/cadastro.html`, `FRONT/curriculo.html` e `FRONT/desligamento.html`.
- Modificar `.gitignore`: acrescentar `dev/capturas/`.

---

### Task 1: Contrato, pré-visualização e verificador

**Files:** Create `dev/requirements-dev.txt`, `dev/contrato.py`, `dev/contrato.json`, `dev/preview.py`, `dev/verificar_telas.py`. Modify `.gitignore`.

**Interfaces:**
- Produces: `python dev/contrato.py --gerar [--ref REF]` e `python dev/contrato.py --checar [--pasta DIR]` (saída 0 = OK, 1 = violação, com a lista do que quebrou).
- Produces: `python dev/preview.py`, que serve em `http://127.0.0.1:2001`.
- Produces: `python dev/verificar_telas.py [rota ...] [--sem-movimento]`. Ele sobe o `dev/preview.py` sozinho, espera a porta, roda e encerra. Sai com 0 se tudo passar. Rotas: `bonus`, `bonus-lista`, `bonus-resultado`, `cadastro`, `curriculo`, `curriculo-erro`, `turnover`, `turnover-erro`, `login`; sem argumento, roda todas.
- Produces: `CHECAGENS_ROTA: dict[str, list[Callable[[Page], None]]]` em `verificar_telas.py`, onde as Tasks 3–7 acrescentam as checagens de cada tela.

- [ ] **Step 1: Criar o branch e instalar o Playwright no `.venv`.** Rodar `git switch -c redesign-branco-vermelho` e `./.venv/Scripts/python.exe -m pip install -r dev/requirements-dev.txt`. Não baixar navegadores: o verificador usa `p.chromium.launch(channel="chrome")`.

- [ ] **Step 2: Escrever `dev/contrato.py`.** Para cada arquivo `FRONT/{index,cadastro,curriculo,desligamento,login_erro}.html`, extrair:
  - `ids` (conjunto);
  - `forms` (lista ordenada de `(action, method em minúsculas com padrão "get", enctype ou "")`);
  - `names` (multiconjunto dos `name` de input, select, textarea e button);
  - `jinja` (multiconjunto de `{% … %}` e `{{ … }}`, com espaços normalizados);
  - `scripts_externos` (lista dos `src`);
  - `js_inline_sha256` (sha256 dos conteúdos de `<script>` sem `src`, concatenados);
  - `js_classes` (classes citadas pelo JS inline em `class=`/`className`/`classList.*`/`querySelector*`, só como informação).

  Com `--gerar`, ler os arquivos com `git show REF:FRONT/<arquivo>` (`REF` padrão `HEAD`) e gravar `dev/contrato.json`. Com `--checar`, ler os arquivos atuais e aplicar as regras:
  - os `ids` de antes estão todos nos de depois;
  - `forms`, `names` e `jinja` são iguais;
  - os `scripts_externos` de antes estão todos nos de depois;
  - `js_inline_sha256` é igual, exceto em `desligamento.html`.

- [ ] **Step 3: Gerar o contrato e checar o próprio contrato.** Rodar `python dev/contrato.py --gerar`, depois `python dev/contrato.py --checar`. Esperado: `contrato OK (5 telas)` e saída 0.

- [ ] **Step 4: Teste negativo do contrato.** Copiar `FRONT/` para o scratchpad, apagar ali `id="kpiTurnover"` do `desligamento.html` e mudar um caractere do `<script>` do `index.html`. Rodar `python dev/contrato.py --checar --pasta <cópia>`. Esperado: saída 1, com o `kpiTurnover` faltando e o JS do `index.html` alterado.

- [ ] **Step 5: Escrever `dev/preview.py`.** Ele precisa rodar da raiz do projeto, porque o `llm.py` chama `load_dotenv()` no diretório atual. Passos:
  - chamar `load_dotenv(".env")`;
  - preencher `SUPABASE_URL=http://127.0.0.1:9`, `SUPABASE_ANON_KEY=preview`, `RH_CHAVE_SISTEMA=preview` e `PORTAL_URL=http://127.0.0.1:2001/` com `os.environ.setdefault`;
  - importar `BACK.api.app.app`;
  - pôr em `app.before_request_funcs[None]`, na posição 0, uma função que grava na sessão `acesso_user="preview"`, `acesso_nome="Maria Aparecida dos Santos Albuquerque"`, `acesso_email="maria.aparecida.santos.albuquerque@motomar.com.br"`, `acesso_conferido_em=time.time()` e `acesso_ultima_ok=time.time()`;
  - trocar `BACK.authentication.google_login.usuario_logado` por uma função que devolve `{"email": "maria.aparecida.santos.albuquerque@motomar.com.br", "nome": "Maria Aparecida dos Santos Albuquerque", "foto": ""}`;
  - registrar `GET /__preview/bonus-resultado`, que faz `render_template("index.html", resultado=<texto de 3 parágrafos com uma linha de 120+ caracteres sem espaço>, vendedores=[3 dicts com nome, id, tipo, meta, motos, bonus, um deles com nome de 40+ caracteres])`;
  - rodar `app.run(host="127.0.0.1", port=2001, debug=False, use_reloader=False)`.

  Nada disso altera arquivos do back.

- [ ] **Step 6: Escrever `dev/verificar_telas.py` com as checagens comuns.** Para cada rota, abrir em 1440×900 e em 390×844, esperar `networkidle` e o hook da rota, e aplicar as checagens abaixo. Se o argumento `--sem-movimento` vier, abrir o contexto com `reduced_motion="reduce"`.
  - **sem-erro-js:** nenhum `pageerror`, e nenhum `console.error` além de "Failed to load resource".
  - **fundo-branco:** `getComputedStyle(document.body).backgroundColor === "rgb(255, 255, 255)"`.
  - **fontes:** a `font-family` do `h1` começa com `Jost`, a do `body` com `Inter`, e `document.fonts.check('300 16px Jost')` e `document.fonts.check('400 16px Inter')` dão verdadeiro.
  - **legibilidade:** todo elemento visível com nó de texto próprio não vazio, fora de `#printReport`, `#printSandbox` e `[disabled]`, tem contraste WCAG ≥ 4,5 quando a fonte é menor que 18px e ≥ 3,0 nos outros casos. O fundo efetivo é o primeiro ancestral com `background-color` de alfa ≥ 0,5; se esse ancestral tiver `background-image`, o elemento é pulado; sem ancestral, vale branco. O relatório lista até 10 casos, com seletor, cores e razão.
  - **sem-superficie-escura:** nenhum elemento visível (fora `canvas`, `img`, `svg`, `#printReport` e `#printSandbox`) com área maior que 2000px², luminância do fundo < 0,35 e `max(r,g,b) - min(r,g,b) < 40` (cinza ou preto; o vermelho da marca passa).
  - **hidden:** todo `[hidden]` tem `display: none`.
  - **revelar:** depois de rolar até o fim em passos de 400px e esperar 1,5s, todo `[data-rh-revelar]` tem `opacity` `"1"`. Com `--sem-movimento`, isso vale já no `DOMContentLoaded` e o `<html>` não tem a classe `rh-anim`.
  - **sobrepostos-fora-de-animacao:** `document.querySelector('[data-rh-revelar] :is(.modal-overlay,.loading-screen,.toast-container,#printReport,#printSandbox)') === null`.
  - **sem-rolagem-lateral** (só em 390px): `document.documentElement.scrollWidth <= innerWidth + 1`.
  - **captura:** página inteira em `dev/capturas/<rota>-<largura>.png`.

  Endereços das rotas:
  - `bonus` → `/`;
  - `bonus-lista` → `/`, preenchendo `input[name=nome]` com `all` e enviando o formulário de `action="/buscar"`;
  - `bonus-resultado` → `/__preview/bonus-resultado`;
  - `cadastro` → `/cadastro`;
  - `curriculo` → `/curriculo`;
  - `curriculo-erro` → `/curriculo`, com `page.route("**/buscar-curriculos", status 500, corpo {"success":false,"message":"Falha simulada"})`;
  - `turnover` → `/desligamento`;
  - `turnover-erro` → `/desligamento`, com `**/api/desligamentos` e `**/api/contratacoes` devolvendo 500;
  - `login` → `/oauth2callback?error=access_denied` (status 401 é o esperado).

- [ ] **Step 7: Rodar contra as telas atuais.** Rodar `python dev/verificar_telas.py`. Esperado: saída 1, com **fundo-branco** e **fontes** falhando em todas as rotas, o que prova que as checagens enxergam o tema escuro. As capturas são geradas. Se **sem-erro-js** falhar aqui, isso é problema anterior ao redesign: registrar no relatório da tarefa e seguir.

- [ ] **Step 8: Commit.** Acrescentar `dev/capturas/` ao `.gitignore`. Commitar `dev/` (sem `capturas`), `.gitignore`, o spec e este plano: `git add -- dev .gitignore docs/superpowers && git commit -m "Ferramentas para verificar o redesign das telas"`.

---

### Task 2: Base comum e tela "Login necessário"

**Files:** Create `FRONT/static/rh-base.css`, `FRONT/static/rh-base.js`, `dev/test_rh_base.mjs`. Rewrite `FRONT/static/conta-logada.css`. Modify `FRONT/login_erro.html`.

**Interfaces:**
- Produces, em `rh-base.js` (script clássico, sem `defer`, carregado no `<head>` antes de qualquer script inline, e exportado com `module.exports` quando `module` existe):
  - `RH.cores`: `{vermelho:"#E8232A", vermelhoForte:"#D91F26", tinta:"#16161A", tinta2:"#3F3F46", apagado:"#71717A", linha:"#ECECEF", grade:"#F0F0F2", branco:"#FFFFFF", sucesso:"#15803D", categorias:["#E8232A","#27272A","#F4A3A6","#8E8E96","#B5161C","#D4D4D8","#F06A6E","#55555E","#FAD4D5","#BFBFC6"]}`.
  - `RH.movimentoReduzido(): boolean`.
  - `RH.lerNumero(texto: string): {prefixo: string, valor: number, casas: number, sufixo: string, milhar: boolean} | null`. Segue o padrão pt-BR, com `,` decimal e `.` de milhar. Pega o primeiro trecho que casa com `/-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:,\d+)?/`. O `prefixo` e o `sufixo` são o texto antes e depois, preservados exatamente, inclusive NBSP.
  - `RH.escreverNumero(molde, valor: number): string`. Usa `molde.casas` casas decimais com `,` e só agrupa milhar com `.` se `molde.milhar`.
  - `RH.contar(el: Element, alvo: string, duracaoMs = 900): void`. Grava `el.dataset.rhAlvo = alvo` e anima com easeOutCubic via `requestAnimationFrame`, do número mostrado no momento (ou 0) até o alvo. A última escrita é exatamente `alvo`. Sem número no alvo, ou com movimento reduzido, escreve `alvo` direto. Uma nova chamada cancela a animação anterior do mesmo elemento.
  - `RH.iniciar(): void`. Roda sozinho no `DOMContentLoaded`. Ele:
    - liga a entrada dos `[data-rh-revelar]` com `IntersectionObserver` (threshold 0,08). Cada elemento ganha `rh-visivel`, com `transitionDelay = min(posição entre irmãos [data-rh-revelar], 5) × 70ms`. Como segurança, todos ganham `rh-visivel` depois de 2500ms.
    - para cada `[data-rh-contar]`, chama `contar` com o texto inicial e passa a observar com `MutationObserver` (`childList`, `characterData` e `subtree`), para chamar `contar(el, novoTexto)` quando o JS da tela trocar o texto. As escritas do próprio `contar` não disparam nova contagem.
  - Na carga do script (topo do arquivo, sem esperar o DOM), adiciona `rh-anim` ao `<html>`, a menos que o movimento seja reduzido ou falte `IntersectionObserver`.
  - Se `window.Chart` existir no `DOMContentLoaded`, define `Chart.defaults.animation.duration = 900` e `easing = "easeOutQuart"`, ou `Chart.defaults.animation = false` com movimento reduzido.
- Produces, em `rh-base.css`: as variáveis das Global Constraints, a fonte e o fundo do `body`, `[hidden]{display:none!important}`, o anel de foco (`:focus-visible` com borda `--rh-vermelho` e `box-shadow: 0 0 0 3px rgba(232,35,42,.14)`) e os controles de formulário no nível do elemento (input de texto, número, e-mail, busca e arquivo, select e textarea: borda 1px `--rh-linha-forte`, raio 8px, altura 40px). Também as regras `.rh-anim [data-rh-revelar]` (opacity 0, translateY(14px)) e `.rh-visivel` (transição de .6s `--rh-ease`), sem transição em `prefers-reduced-motion`.
  - Classes compartilhadas que a base define, e que as telas não redefinem: `.sidebar .brand .brand-logo-img .menu-title .menu .menu a .menu a.active .menu-icon .sidebar-bottom .sidebar-dot .system-status .status-dot .online .main .page-head .page-head h1 .page-head h1 span .page-head p .status-chip .dot .breadcrumb .section-header .section-title .section-description .stats .stat-card .stat-icon .stat-info .btn .btn-primary .btn-outline .empty-state .loading-screen .loading-screen.active .loading-content .loading-logo .loader .loading-progress .toast-container .toast .toast.success .toast.error .toast.info .toast-icon .rh-cartao`.
  - `.rh-cartao` (o cartão de referência, que as telas imitam): fundo branco, borda 1px `--rh-linha`, `--rh-raio` e padding 28px. No hover, borda `--rh-linha-forte` e `--rh-sombra-hover`, com transição de 160ms.
  - Menu lateral: fixo, com `--rh-menu-largura`, branco, borda direita `--rh-linha`. O item ativo tem texto `--rh-vermelho-texto`, fundo `--rh-vermelho-suave` e uma barra vermelha de 2px à esquerda, que cresce com `scaleY` no hover e quando fica ativo. Ícones em traço 1,5.
  - Em telas ≤ 900px, o menu vira uma faixa no topo, com o logo e os links roláveis na horizontal, e o `.main` perde a margem.
  - Cabeçalho: `h1` em Jost 300, 40px, `letter-spacing: -0.01em`, cor `--rh-tinta`, e o `span` em `--rh-vermelho`. O `p` em Inter 300, 15px, `--rh-tinta-2`, com largura máxima de 62ch.
  - Tela de carregamento: sobreposição `rgba(255,255,255,.94)` com `backdrop-filter: blur(6px)`, o logo, uma trilha de 2px com uma faixa vermelha deslizando e o título em Jost 300.
  - Avisos (toast): cartão branco, borda 1px, sombra de modal e uma tarja de 3px à esquerda (vermelho no erro, `--rh-sucesso` no sucesso e `--rh-tinta-2` na informação). Entram deslizando da direita.

- [ ] **Step 1: Escrever os testes que falham, em `dev/test_rh_base.mjs`** (`node:test` com `createRequire("../FRONT/static/rh-base.js")`):
  - `lerNumero("2,59%")` → `{prefixo:"", valor:2.59, casas:2, sufixo:"%", milhar:false}`;
  - `lerNumero("R$\u00a060.148,97")` → `{prefixo:"R$\u00a0", valor:60148.97, casas:2, sufixo:"", milhar:true}`;
  - `lerNumero("188")` → `{prefixo:"", valor:188, casas:0, sufixo:"", milhar:false}`;
  - `lerNumero("12 rescisões")` → `valor` 12, `sufixo` `" rescisões"`;
  - `lerNumero("—")`, `lerNumero("Carregando...")` e `lerNumero("")` → `null`;
  - `escreverNumero(lerNumero("R$\u00a060.148,97"), 1234.5) === "R$\u00a01.234,50"`;
  - `escreverNumero(lerNumero("2,59%"), 1) === "1,00%"`;
  - `escreverNumero(lerNumero("188"), 93.6) === "94"`;
  - `escreverNumero(lerNumero("1234"), 1234) === "1234"`;
  - ida e volta: para cada amostra `s` de `["2,59%","R$\u00a060.148,97","188","1234","0","12 rescisões","-3,5"]`, `escreverNumero(lerNumero(s), lerNumero(s).valor) === s`;
  - `RH.cores.categorias.length === 10` e todas diferentes.

- [ ] **Step 2: Rodar e ver falhar.** Rodar `node --test dev/test_rh_base.mjs`. Esperado: FAIL, porque o módulo não existe.

- [ ] **Step 3: Implementar `FRONT/static/rh-base.js`** conforme o bloco Interfaces.

- [ ] **Step 4: Rodar e ver passar.** Rodar `node --test dev/test_rh_base.mjs`. Esperado: todos PASS.

- [ ] **Step 5: Implementar `FRONT/static/rh-base.css`** conforme o bloco Interfaces, e reescrever `FRONT/static/conta-logada.css` para o branco:
  - fundo `--rh-fundo-suave`, borda `--rh-linha` e raio 10px;
  - a inicial num círculo de 36px com borda 1px `--rh-vermelho` e letra `--rh-vermelho-texto` em Jost 400;
  - o nome em Inter 500, 14px, `--rh-tinta`, e o e-mail em Inter 300, 12px, `--rh-apagado`;
  - nome e e-mail continuam com `overflow-wrap: anywhere`;
  - sem margem negativa, porque o espaçamento vem da base.

- [ ] **Step 6: Refazer `FRONT/login_erro.html`.** Trocar a fonte, ligar `rh-base.css` e `rh-base.js` e reescrever o `<style>`:
  - cartão `.rh-cartao` centralizado com largura máxima de 420px;
  - o logo (`/static/motomar_rh.svg`, 140px) acima do `h1` em Jost 300, 26px, sem caixa alta;
  - `.primary` com o mesmo visual de `.btn-primary` e `.secondary` com o mesmo visual de `.btn-outline`;
  - `data-rh-revelar` no cartão.

  As classes `.card`, `.actions`, `.primary` e `.secondary` e o texto `{{ mensagem }}` continuam.

- [ ] **Step 7: Verificar.** Rodar `python dev/verificar_telas.py login`, `python dev/verificar_telas.py login --sem-movimento` e `python dev/contrato.py --checar`. Esperado: tudo PASS. Olhar `dev/capturas/login-1440.png` e `login-390.png`.

- [ ] **Step 8: Commit.** `git add -- FRONT/static/rh-base.css FRONT/static/rh-base.js FRONT/static/conta-logada.css FRONT/login_erro.html dev/test_rh_base.mjs && git commit -m "Base visual branca e vermelha e tela de login refeita"`

---

### Task 3: Tela Bônus (`/`)

**Files:** Modify `FRONT/index.html` (o `<head>`, o `<style>` inteiro e a marcação; o `<script>` fica intocado).

**Interfaces:**
- Consumes: as classes compartilhadas, as variáveis, `data-rh-revelar` e `data-rh-contar` da Task 2, e `CHECAGENS_ROTA` da Task 1.

- [ ] **Step 1: Acrescentar as checagens da tela** em `CHECAGENS_ROTA`:
  - `bonus-lista` e `bonus-resultado` têm pelo menos 1 `.seller-row`, e o `.loading-screen` não está visível depois da navegação;
  - `bonus-resultado` mostra `.ai-result` visível;
  - em `bonus`, o `<strong>` de "Vendedores cadastrados" termina com o texto igual ao `data-rh-alvo`.

- [ ] **Step 2: Ver falhar.** Rodar `python dev/verificar_telas.py bonus bonus-lista bonus-resultado`. Esperado: FAIL em fundo-branco e fontes.

- [ ] **Step 3: Trocar a fonte e ligar a base.** No `<head>`: os links de fonte das Global Constraints no lugar da Archivo, e `<link rel="stylesheet" href="/static/rh-base.css">` mais `<script src="/static/rh-base.js"></script>` antes do `<style>`. O `conta-logada.css` continua depois do `<style>`.

- [ ] **Step 4: Reescrever o `<style>` só com o que é desta tela.** As classes da base não são redefinidas.
  - Classes desta tela: `container section deck rail ai-card ai-card-header ai-icon ai-command-button ai-footer ai-status ai-result ai-result-header ai-result-icon ai-result-content command-examples command-example command-input documents-card card-kicker card-sub upload-form upload-button selected-files process-card process-icon process-actions process-button export-pdf-button export-pdf-icon search-card search-form input-wrapper search-button seller-list seller-head seller-row seller-main seller-avatar seller-name seller-id seller-field bonus` e `body.loading-active`, que só trava a rolagem.
  - Cartões: fundo branco, borda `--rh-linha`, `--rh-raio` e padding 28px. No hover, borda `--rh-linha-forte` e `--rh-sombra-hover`, com transição de 160ms.
  - `.ai-result-content` com `white-space: pre-wrap` e `overflow-wrap: anywhere`.
  - Lista de vendedores: linhas separadas por `--rh-linha`, hover `--rh-fundo-suave`, `.bonus` em Jost 400 com `--rh-vermelho-texto` e avatar no mesmo estilo da inicial da conta.
  - O `.upload-button`, o `.process-button` e o `.search-button` seguem `.btn-primary`. O `.export-pdf-button` e os `.command-example` seguem `.btn-outline`.
  - O `<input type=file>` ganha um visual próprio com `::file-selector-button`.
  - Em telas ≤ 900px, `.deck`, `.rail`, `.stats` e o formulário de busca ficam em uma coluna, e as linhas de vendedor viram cartões empilhados.

- [ ] **Step 5: Ajustar a marcação.**
  - Remover o `<div class="livery">`.
  - Pôr `data-rh-revelar` em `.page-head`, em cada `.stat-card`, em `.ai-card`, `.documents-card`, `.process-card` e `.search-card`, e em `.seller-list` ou `.empty-state`.
  - Pôr `data-rh-contar` no `<strong>` de vendedores cadastrados.
  - Trocar os ícones de texto por SVG em traço 1,5 e 20px: "US" → users, "IA" e os "✦" → sparkles, "PDF" → file-text, "↓" → download. Usar os caminhos SVG do Lucide.

- [ ] **Step 6: Verificar.** Rodar `python dev/verificar_telas.py bonus bonus-lista bonus-resultado`, depois com `--sem-movimento`, e `python dev/contrato.py --checar`. Esperado: tudo PASS. Olhar as 6 capturas.

- [ ] **Step 7: Commit.** `git add -- FRONT/index.html dev/verificar_telas.py && git commit -m "Tela de Bônus no visual novo"`

---

### Task 4: Tela Novo vendedor (`/cadastro`)

**Files:** Modify `FRONT/cadastro.html`.

**Interfaces:** Consumes: o mesmo da Task 3.

- [ ] **Step 1: Acrescentar a checagem da tela.** Em `cadastro`, depois de `focus()` no primeiro `input` do formulário `/cadastrar`, o `box-shadow` ou o `outline` dele é diferente de `none`. O formulário não é enviado.

- [ ] **Step 2: Ver falhar.** Rodar `python dev/verificar_telas.py cadastro`. Esperado: FAIL em fundo-branco e fontes.

- [ ] **Step 3: Trocar a fonte, ligar a base e reescrever o `<style>`** como no Step 3 da Task 3.
  - Classes desta tela: `layout content form-layout card card-header card-icon card-icon.red form-grid form-group form-group.full field-hint required button-area cancel-button side-card side-icon steps step step-number bonus-box`.
  - Rótulos em caixa alta de 11px, e `.required` com `--rh-vermelho-texto`.
  - O botão de enviar segue `.btn-primary` e o `.cancel-button` segue `.btn-outline`.
  - `.step-number` é um círculo de 28px com borda 1px `--rh-vermelho` e número Jost 400.
  - Em telas ≤ 900px, `.form-layout` e `.form-grid` ficam em uma coluna.

- [ ] **Step 4: Ajustar a marcação.** Remover o `.livery`. Pôr `data-rh-revelar` em `.page-head`, `.breadcrumb`, `.card` e `.side-card`. Trocar o "＋" de `.card-icon` e os glifos de `.side-icon` por SVG em traço 1,5 (user-plus e info).

- [ ] **Step 5: Verificar.** Rodar `python dev/verificar_telas.py cadastro`, depois com `--sem-movimento`, e `python dev/contrato.py --checar`. Esperado: PASS. Olhar as capturas.

- [ ] **Step 6: Commit.** `git add -- FRONT/cadastro.html dev/verificar_telas.py && git commit -m "Tela de Novo vendedor no visual novo"`

---

### Task 5: Tela Triagem de currículos (`/curriculo`)

**Files:** Modify `FRONT/curriculo.html` (o `<script>` fica intocado).

**Interfaces:** Consumes: o mesmo da Task 3.

- [ ] **Step 1: Acrescentar as checagens da tela.**
  - Em `curriculo`, `#importedCount` termina igual ao `data-rh-alvo`, e a `#tabelaCurriculos` mostra linhas ou um `.table-empty` visível.
  - Em `curriculo-erro`, `.notice` (ou `.table-empty`) fica visível e passa na legibilidade.
  - Nenhuma checagem clica em `.btn-analisar`.

- [ ] **Step 2: Ver falhar.** Rodar `python dev/verificar_telas.py curriculo curriculo-erro`. Esperado: FAIL em fundo-branco e fontes.

- [ ] **Step 3: Trocar a fonte, ligar a base e reescrever o `<style>`.**
  - Classes da marcação: `container section counter curriculos-container curriculos-header curriculos-heading curriculos-heading-icon tabela-wrapper table-actions table-loading total-badge btn-refresh btn-fechar footer notice notice.success notice.error notice.info operation-card operation-icon operation-tag operations-grid results-card results-header results-list resultado-analise analise-grid analise-header analise-subtitulo user-chip user-chip-info user-chip-inicial user-chip-sair`.
  - Classes criadas pelo JavaScript, que também precisam de estilo: `acoes-curriculo analise-secao analise-secao.destaque analise-secao.largura-total btn-analisar btn-baixar remetente-avatar remetente-cell remetente-nome result-item spinner status-analise table-empty`.
  - Tabela: cabeçalho em caixa alta de 11px `--rh-apagado` sobre `--rh-fundo-suave`, linhas com `--rh-linha` e hover `--rh-fundo-suave`.
  - `.btn-analisar` segue `.btn-primary` em tamanho pequeno, e `.btn-baixar` e `.btn-refresh` seguem `.btn-outline`.
  - `.analise-secao.destaque` tem borda esquerda de 2px `--rh-vermelho`.
  - `.spinner` é um anel de 2px com o arco vermelho.
  - Avisos (`.notice`): cartão com a tarja de 3px nas cores da Task 2.
  - Em telas ≤ 900px, a tabela rola dentro do `.tabela-wrapper` e não a página, e `.operations-grid` e `.analise-grid` ficam em uma coluna.

- [ ] **Step 4: Ajustar a marcação.** Remover o `.livery`. Pôr `data-rh-revelar` em `.page-head`, em cada `.stat-card`, em cada `.operation-card`, em `.curriculos-container` e em `.results-card`. Pôr `data-rh-contar` em `#importedCount`, `#analyzedCount` e `#averageScore`. Trocar os glifos "↥", "✦" e "✓" por SVG (upload, sparkles, check).

- [ ] **Step 5: Verificar.** Rodar `python dev/verificar_telas.py curriculo curriculo-erro`, depois com `--sem-movimento`, e `python dev/contrato.py --checar`. Esperado: PASS. Olhar as capturas.

- [ ] **Step 6: Commit.** `git add -- FRONT/curriculo.html dev/verificar_telas.py && git commit -m "Tela de Triagem de currículos no visual novo"`

---

### Task 6: Tela TurnOver (`/desligamento`): estilo e marcação

**Files:** Modify `FRONT/desligamento.html` (o `<head>`, o `<style>` e a marcação; o `<script>` fica para a Task 7).

**Interfaces:** Consumes: o mesmo da Task 3.

- [ ] **Step 1: Acrescentar as checagens da tela.**
  - Em `turnover`, esperar até 20s `#kpiTurnover` deixar de ser `—`. Clicar no primeiro `.person-name`: `#detailModal` ganha `.open`, fica visível, e a caixa do `.modal` fica dentro da viewport, com o centro horizontal a até 40px do centro da tela. A legibilidade é aplicada dentro do modal. Clicar em `.modal-close` remove `.open`. Digitar "a" em `.comments-search input` não gera erro.
  - Em `turnover-erro`, a mensagem de erro do painel e os `.empty-state` e `.chart-empty` visíveis passam na legibilidade.

- [ ] **Step 2: Ver falhar.** Rodar `python dev/verificar_telas.py turnover turnover-erro`. Esperado: FAIL em fundo-branco e fontes.

- [ ] **Step 3: Trocar a fonte e ligar a base** (os links de fonte, `rh-base.css` e `rh-base.js` no `<head>`, antes de `chart.js`). Os três `<script src>` de CDN continuam.

- [ ] **Step 4: Reescrever o `<style>`.** As regras do relatório e da impressão (`#printReport`, `.rp-doc`, todas as `.rp-*`, `#printSandbox` e `@media print`) são mantidas como estão, só com `"Archivo"` trocado por `"Inter"` no `.rp-doc`. O resto é reescrito.
  - Classes da marcação: `app content-grid history-column panel panel-header panel-title panel-description chart-area comparison-panel comparison-chart comparison-legend legend-item legend-dot legend-label kpis kpi kpi-top kpi-icon kpi-label kpi-value kpi-description export-button export-button.secondary head-actions subtitle rescisoes-stats rescisao-stat rescisao-stat-label rescisao-stat-value rescisoes-tabs rescisao-tab tab-count rescisao-select exit-charts exit-chart-panel exit-chart-area rating-section rating-panel rating-charts rating-chart-area rating-average comments-panel comments-header comments-heading comments-icon comments-count comments-search comments-inbox comments-no-results comments-footer clear-button search-box table-panel table-tools table-wrap loading modal-overlay modal-overlay.open modal modal-header modal-kicker modal-title modal-subtitle modal-close modal-body full`.
  - Classes criadas pelo JavaScript: `ativo avatar chart-empty detail-card detail-grid detail-label detail-section detail-section-title detail-value donut-area donut-dot donut-label donut-legend donut-row donut-val donut-wrap feed-comment feed-comment-text feed-comment-top inbox-feed inbox-feed-header inbox-feed-list inbox-rail inbox-topic inbox-topic-count inbox-topic-label movement num open person-hint person-name profile-banner profile-main profile-meta profile-name profile-type survey-answer survey-question survey-table survey-table-wrap topic-avatar topic-person topic-person-meta topic-person-name`, além de `.rescisao-tab.ativo`, `.rescisao-select.ativo` e `.inbox-topic.ativo`.
  - KPIs: rótulo em caixa alta de 11px, valor em Jost 200, 40px, com `font-variant-numeric: tabular-nums`. O valor de `#kpiTurnover` fica em `--rh-vermelho` e os outros em `--rh-tinta`. O `.kpi-icon` é sempre neutro (círculo de 36px com borda `--rh-linha` e ícone `--rh-apagado`), porque `.blue` e `.green` deixam de ter cor.
  - Ícones Lucide: `.lucide{stroke-width:1.5}`.
  - Abas: texto `--rh-tinta-2`. A `.rescisao-tab.ativo` tem sublinhado de 2px `--rh-vermelho` e texto `--rh-tinta`.
  - Modal: `.modal-overlay` com `rgba(22,22,26,.28)` e `backdrop-filter: blur(4px)`. O `.modal` é branco, com `--rh-raio`, `--rh-sombra-modal`, largura máxima de 880px e entrada com fade e escala (.985 → 1) em 220ms. O `.profile-banner` fica claro (`--rh-fundo-suave` com uma linha vermelha de 2px no topo).
  - Pizza e rosca: `.donut-legend` com os pontos e os valores em `--rh-tinta-2`.
  - Os breakpoints atuais (1400, 1200, 1000, 850 e 600px) continuam, com o mesmo comportamento de coluna.

- [ ] **Step 5: Ajustar a marcação.** Remover o `.livery`. Pôr `data-rh-revelar` em `.page-head`, em cada `.kpi`, em cada `<section>` filho direto de `.main` e em cada `.exit-chart-panel` e `.rating-panel`. Nunca no `.app`, nem em ancestral do `#detailModal`, do `#printReport` ou do `#printSandbox`. Pôr `data-rh-contar` em `#kpiDesligamentos`, `#kpiContratacoes`, `#kpiMes`, `#kpiTurnover`, `#rescisoesQtd`, `#rescisoesLiquido`, `#rescisoesFgts`, `#rescisoesCountMes`, `#rescisoesCountAno` e `#rescisoesCountGeral`. Os `style="margin-bottom:22px"` das seções viram uma classe da página com o espaçamento novo.

- [ ] **Step 6: Verificar.** Rodar `python dev/verificar_telas.py turnover turnover-erro`, depois com `--sem-movimento`, e `python dev/contrato.py --checar`. Esperado: PASS. Os gráficos ainda estão com as cores antigas, o que é esperado até a Task 7. Olhar as capturas.

- [ ] **Step 7: Commit.** `git add -- FRONT/desligamento.html dev/verificar_telas.py && git commit -m "Tela de TurnOver no visual novo"`

---

### Task 7: TurnOver: gráficos e cores no JavaScript

**Files:** Modify `FRONT/desligamento.html` (só o `<script>` inline).

**Interfaces:**
- Consumes: `RH.cores` da Task 2.

- [ ] **Step 1: Acrescentar as checagens da tela.**
  - **cores-antigas:** fora da linha `const RP = …` e das duas linhas da paleta do relatório logo abaixo dela, o `<script>` inline do `desligamento.html` não contém nenhum de `#9a9aa4`, `#16161b`, `#101014`, `#f2f2f5`, `#c9c9d1`, `#d7d7de`, `#ff7682`, `#70707c`, `#ff9ea8`, `rgba(255,255,255`, `rgba(242,242,245` e `#e8102e`.
  - Em `turnover`: `Chart.defaults.color === RH.cores.apagado`. Todo `canvas` dentro de `.app` tem `Chart.getChart(canvas)` ou um `.chart-empty` irmão visível. Nenhuma `Chart.instances` tem `JSON.stringify(config.options)` contendo `255,255,255`.
  - Item 5 do Review Focus: clicar nas `.rescisao-tab` na ordem mês, ano, geral, mês, com 50ms entre cliques. Esperar 1,5s. Todo `[data-rh-contar]` deve ter `textContent === dataset.rhAlvo`, e `#rescisoesQtd` deve valer o número de `tr` com `.person-name` em `#rescisoesTable` (ou `0`).

- [ ] **Step 2: Ver falhar.** Rodar `python dev/verificar_telas.py turnover`. Esperado: FAIL em cores-antigas e em `Chart.defaults.color`.

- [ ] **Step 3: Trocar as cores, localizando pelo conteúdo** (os números de linha mudaram na Task 6):

  | Onde (texto atual) | Novo |
  |---|---|
  | `Chart.defaults.font.family = "Archivo, sans-serif";` | `"Inter, sans-serif"`. Logo abaixo: `Chart.defaults.font.weight = 300`, `Chart.defaults.plugins.tooltip` com `backgroundColor: RH.cores.branco`, `titleColor: RH.cores.tinta`, `bodyColor: RH.cores.tinta2`, `borderColor: "#DCDCE0"`, `borderWidth: 1`, `padding: 10`, `cornerRadius: 8` |
  | `Chart.defaults.color = "#9a9aa4";` | `RH.cores.apagado` |
  | `const coresGraficos = [ … 14 cores … ]` | `RH.cores.categorias` |
  | turnover: `borderColor:"#e8102e"`, `backgroundColor:"rgba(232,16,46,.12)"`, `pointBackgroundColor:"#e8102e"` | `RH.cores.vermelho`, `"rgba(232,35,42,.08)"`, `RH.cores.branco` mais `pointBorderColor: RH.cores.vermelho`, `borderWidth: 1.5`, `tension: .35` |
  | todo `ticks:{color:"#9a9aa4"…}` e `color:"#9a9aa4"` nas escalas | `RH.cores.apagado` |
  | todo `grid:{color:"rgba(255,255,255,.07)"}` | `RH.cores.grade` |
  | a paleta da rosca `"#e8102e","#d7d7de","#ff7682","#70707c","#d41f35","#f2f2f5","#ff9ea8","#9a9aa4"` | `RH.cores.categorias` |
  | o contraste do texto na fatia: `luminancia > 0.6 ? "#101014" : "#f2f2f5"` | `luminancia > 0.6 ? RH.cores.tinta : RH.cores.branco` |
  | `borderColor:"#16161b"` e `hoverBorderColor:"#16161b"` (rosca e comparação) | `RH.cores.branco` |
  | `backgroundColor:"#101014"` (as duas tooltips locais) | remover a linha, para valer o padrão da tooltip |
  | o texto do centro da rosca: `ctx.fillStyle = "#f2f2f5"` / `"#9a9aa4"` | `RH.cores.tinta` / `RH.cores.apagado`, com a fonte do número em Jost 300 |
  | as barras de desligamentos: `"rgba(232,16,46,.82)","#e8102e"` | `"rgba(232,35,42,.85)", RH.cores.vermelho` |
  | as barras de contratações: `"rgba(242,242,245,.78)","#d7d7de"` | `RH.cores.tinta2, RH.cores.tinta2` |
  | a comparação: `backgroundColor:["#e8102e","#d7d7de"]` | `[RH.cores.vermelho, RH.cores.tinta2]` |
  | as barras das avaliações: `"rgba(232,16,46,.82)"` / `"#e8102e"` e `ticks:{color:"#c9c9d1",font:{weight:"bold"}}` | `"rgba(232,35,42,.85)"` / `RH.cores.vermelho` e `ticks:{color: RH.cores.tinta2, font:{weight:"500"}}` |
  | a célula do líquido nas rescisões: `style="color:#f2f2f5;font-weight:700;white-space:nowrap"` | `style="color:var(--rh-tinta);font-weight:500;white-space:nowrap"` |

  Os pontos de legenda da comparação na marcação (`.legend-dot`) precisam usar as mesmas duas cores (vermelho e `--rh-tinta-2`): ajustar no `<style>` se ainda não estiver assim. O `const RP` e a paleta do relatório não mudam.

- [ ] **Step 4: Verificar.** Rodar `python dev/verificar_telas.py turnover turnover-erro`, depois com `--sem-movimento`, e `python dev/contrato.py --checar`. Esperado: PASS. Olhar as capturas, conferindo se os gráficos leem bem no branco e se as categorias da rosca se distinguem.

- [ ] **Step 5: Exportar o relatório em PDF.** Na pré-visualização, clicar no botão de baixar o PDF e abrir o arquivo. Esperado: o relatório sai como antes, agora em Inter.

- [ ] **Step 6: Commit.** `git add -- FRONT/desligamento.html dev/verificar_telas.py && git commit -m "Gráficos do TurnOver nas cores novas"`

---

### Task 8: Conferência final

**Files:** nenhum arquivo novo (só correções, se alguma checagem falhar).

- [ ] **Step 1: Rodar tudo.** Rodar `python dev/verificar_telas.py`, `python dev/verificar_telas.py --sem-movimento`, `python dev/contrato.py --checar` e `node --test dev/test_rh_base.mjs`. Esperado: tudo PASS.

- [ ] **Step 2: Conferir o que não pode mudar.** `git diff --stat main -- BACK main.py` deve sair vazio, e `grep -rn "Archivo" FRONT` também.

- [ ] **Step 3: Revisar a consistência entre as telas.** Olhar as capturas de 1440px e 390px das 9 rotas lado a lado: o mesmo menu, o mesmo cabeçalho, os mesmos botões, os mesmos rótulos e o mesmo uso do vermelho. Corrigir as divergências na base e não nas telas, e rodar o Step 1 de novo.

- [ ] **Step 4: Commit, se houve correção.** `git add -- FRONT && git commit -m "Ajustes finais do visual novo"`
