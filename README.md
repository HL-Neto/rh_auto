# RH Motomar

Sistema interno de RH da Motomar: bônus de vendedores, cadastro de vendedores,
triagem de currículos (Gmail + Gemini) e painel de turnover.

É um único app **Next.js** (JavaScript) que roda na **Vercel**. Os dados ficam no
**Firebase (Firestore)** e a IA é o **Gemini**. Não há mais Python.

| Tela | Endereço | Login |
| --- | --- | --- |
| Bônus | `/` | não |
| Novo vendedor | `/cadastro` | não |
| Triagem de currículos | `/curriculo` | Google (lê o Gmail) |
| Turnover | `/desligamento` | não |

Os formulários do Google Forms que gravam `desligamento` e `contratacoes`
continuam funcionando como antes: eles escrevem direto no Firestore, sem passar
por este app.

---

## Rodar no computador

Precisa do **Node.js 20.9 ou mais novo**.

```bash
npm install
```

Crie o arquivo `.env.local` na raiz (use o `.env.example` como modelo):

```ini
GEMINI_API_KEY=...
FIREBASE_CREDENTIALS_PATH=firebase-credentials.json
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
SESSION_SECRET=...            # 32+ caracteres aleatórios (veja abaixo)
APP_BASE_URL=http://127.0.0.1:2000
```

Suba o servidor. Ele já abre **em 127.0.0.1, porta 2000**, o endereço
cadastrado no Google para o login local (o mesmo do `APP_BASE_URL`):

```bash
npm run dev
```

Abra <http://127.0.0.1:2000>.

> Atenção: localmente o app usa **o Firestore de verdade** (o mesmo da produção).
> Cadastrar, editar ou processar PDFs grava dados reais.

### Verificações

```bash
npm test         # testes automáticos (não tocam no Firestore)
npm run lint
npm run build
```

---

## Variáveis de ambiente

| Variável | Para quê | Onde |
| --- | --- | --- |
| `GEMINI_API_KEY` | Chave do Gemini (Google AI Studio) | local e Vercel |
| `FIREBASE_SERVICE_ACCOUNT` | Conta de serviço do Firebase: o JSON inteiro **ou** o JSON em base64 | Vercel |
| `FIREBASE_CREDENTIALS_PATH` | Caminho do arquivo JSON da conta de serviço | só local |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Cliente OAuth do Google (tipo "Aplicativo da Web") | local e Vercel |
| `SESSION_SECRET` | Senha que criptografa o cookie de login (mínimo 32 caracteres) | local e Vercel |
| `APP_BASE_URL` | Endereço público do app, sem barra no final | local e Vercel |

**Gerar o `SESSION_SECRET`:**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Use um valor diferente na Vercel e no computador.

**Gerar o `FIREBASE_SERVICE_ACCOUNT` em base64** a partir do arquivo
`firebase-credentials.json` (o Firebase Console baixa esse arquivo em
Configurações do projeto → Contas de serviço → Gerar nova chave privada):

PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("firebase-credentials.json")) | Set-Clipboard
```

Git Bash / Linux / macOS:

```bash
base64 -w0 firebase-credentials.json     # no macOS: base64 -i firebase-credentials.json
```

Cole o resultado (uma linha só) como valor de `FIREBASE_SERVICE_ACCOUNT`.

Os arquivos `.env*`, `firebase-credentials.json`, `credentials.json` e
`token.json` estão no `.gitignore` e **nunca** devem ir para o Git.

---

## Login e controle de acesso

Todas as páginas e rotas do app exigem o login do **Supabase da Intranet**
(o mesmo e-mail e senha da Intranet). O controle fica no arquivo `proxy.js`,
que roda antes de cada requisição, registra quem acessou (pessoa, IP e
resultado) e decide: deixar passar, mandar para `/login` ou responder 403
(pessoa ou IP bloqueados, ou sem permissão para o sistema `rh`).

- **Quem libera o acesso** é o painel de administração (`painel-admin`).
- **Cadastro:** quem ainda não tem conta cria em `/criar-conta` (nome, e-mail,
  telefone e senha; origem `rh`). A página abre sem login e avisa que o acesso
  depende de liberação. Conta nova só entra depois que o administrador libera
  o acesso no painel: toda conta nova começa sem permissão em nenhum sistema e não abre nenhuma página dos sistemas até você liberar no painel. Até lá, a pessoa vê "Acesso ainda não liberado".
  Antes de usar, cole no SQL Editor do Supabase da Intranet a migração
  `supabase/migrations/20261217120000_cadastro_com_liberacao.sql`, do repositório da Intranet (passo a passo no README do `painel-admin`). O
  `/cadastro` do RH é outra coisa (cadastro de vendedores) e continua protegido.
- **Login no servidor:** o login é feito no servidor (Server Action em
  `app/login/actions.js`). O cookie de sessão é `HttpOnly`, `SameSite=Lax`,
  `Secure` em produção e dura 7 dias sem uso (cada acesso renova). As opções
  vêm de `opcoesDoCookie`, usadas em `lib/supabase/servidor.js` e em `proxy.js`.
- **Regras de cadastro e mensagens de erro:** `lib/acesso/conta.js` (testes em
  `lib/acesso/conta.test.js`).
- **Rate Limits:** como o login do Portal e do RH agora sai do servidor, todos
  os logins chegam ao Supabase pelo IP da Vercel. Conferir em Authentication →
  Rate Limits o limite de "sign-ups and sign-ins" e aumentar se muita gente
  entrar ao mesmo tempo. Os dois lados: todos os logins do Portal e do RH
  dividem o limite do IP da Vercel, então alguém errando a senha muitas vezes
  pode travar o login de todos por alguns minutos; e aumentar o limite também
  dá mais tentativas a quem tenta adivinhar senhas. Manter ligado "Allow new
  users to sign up" no Supabase.
- **Sair:** o botão "Sair" do menu envia um `POST` para `/sair`, que encerra
  só a sessão do Supabase neste sistema. O login do Google (triagem de
  currículos) é separado e continua saindo por `/logout-google`.
- **Google continua exigindo o login do Supabase:** `/login-google`,
  `/login-erro`, `/oauth2callback` e as rotas de API não são livres.
- **Controle de acesso fora do ar:** se o Supabase não responder em 2 segundos,
  a página abre sem registrar, mas o login continua exigido (decide-se pelo
  cookie de sessão). Se faltarem as variáveis `NEXT_PUBLIC_SUPABASE_*`, o
  porteiro registra um erro no log e deixa passar.
- **Chave do RH recusada (fecha):** se `CHAVE_CONTROLE_ACESSO` estiver errada
  ou desatualizada (por exemplo, depois de gerar chave nova no painel e não
  colar na Vercel), o RH **fica fora do ar**: mostra um aviso com erro 503 em
  vez de abrir sem controle. Para voltar, cole a chave certa na Vercel e
  publique o RH de novo. O Portal e a Intranet, nesse caso, continuam abrindo
  (sem registrar acessos nem aplicar permissões e bloqueios).
- **As 3 variáveis vão juntas na Vercel:** `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `CHAVE_CONTROLE_ACESSO`. Se colocar só as
  duas primeiras, o RH fecha, porque ficará sem a chave.
- **IP só é confiável na Vercel:** no Render, o cabeçalho que informa o IP pode
  ser forjado por quem faz o pedido, então o IP gravado e o bloqueio por IP
  não valem lá. Mais um motivo para desligar o Render depois da mudança.

| Variável | Para quê | Onde |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do Supabase da Intranet | local e Vercel |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública (anon) do Supabase | local e Vercel |
| `CHAVE_CONTROLE_ACESSO` | Chave do sistema `rh`, gerada no painel de administração | local e Vercel |

---

## Publicar na Vercel

1. **Envie o código para o GitHub** (este repositório: `HL-Neto/rh_auto`).

2. **Crie o projeto na Vercel.** Em <https://vercel.com/new>, importe o
   repositório. A Vercel reconhece o Next.js sozinha. Não mude os comandos de
   build.

3. **Cadastre as variáveis** (Settings → Environment Variables, ambiente
   *Production*):
   `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT`, `GOOGLE_CLIENT_ID`,
   `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `APP_BASE_URL`,
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e
   `CHAVE_CONTROLE_ACESSO` (veja "Login e controle de acesso").
   Ainda não sabe o endereço? Faça o primeiro deploy sem `APP_BASE_URL`: o app
   usa o domínio de produção da Vercel automaticamente. Depois cadastre o valor
   (ex.: `https://rh-motomar.vercel.app`) e faça *Redeploy*.

4. **Autorize o novo endereço no Google.** No Google Cloud Console → APIs e
   serviços → Credenciais → o cliente OAuth do sistema → *URIs de
   redirecionamento autorizados*, adicione:

   ```
   https://SEU-ENDERECO.vercel.app/oauth2callback
   ```

   (o mesmo valor de `APP_BASE_URL` + `/oauth2callback`). Mantenha
   `http://127.0.0.1:2000/oauth2callback` para o uso local. Se a tela de
   consentimento estiver em modo "Teste", só os usuários de teste cadastrados
   conseguem entrar.

5. **Teste** as quatro telas no endereço novo. Na triagem de currículos, entre
   com a conta Google e importe alguns currículos.

6. **Desligue o serviço antigo no Render** quando tudo estiver certo. Depois,
   remova `https://rh-motomar.onrender.com/oauth2callback` da lista do passo 4.

### Limites da Vercel que o app já respeita

- **Envio de PDFs de bônus:** até 4 MB por envio (a Vercel recusa corpos acima
  de ~4,5 MB). Para mais arquivos, envie em partes.
- **Tempo de resposta:** as rotas de IA (`/api/comando`, `/api/processar-pdfs`,
  `/analise`, `/push`) podem levar até 300 s, o máximo do plano gratuito.
- **Login nos *previews*:** o login do Google só funciona no endereço de
  produção (`APP_BASE_URL`). Nos endereços de *preview* da Vercel a triagem de
  currículos mostra um aviso de endereço.

---

## Estrutura

```
app/            telas e rotas (App Router)
  api/          vendedores, comando (IA), processar-pdfs, desligamentos, contratacoes, sessao
  curriculo/    triagem de currículos  ·  desligamento/  painel de turnover
  login-google/, oauth2callback/, logout-google/   login com Google (OAuth + PKCE)
components/     menu lateral, overlay de carregamento, avisos
lib/
  bonus/        cálculo, Firestore, relatório PDF, validação de arquivos
  ia/           Gemini: prompts, ferramentas, comando, PDFs de bônus, currículos
  google/       OAuth e sessão em cookie criptografado
  gmail/        importação de currículos e leitura de PDFs
  rh/           desligamentos e contratações
public/static/  logo
```
