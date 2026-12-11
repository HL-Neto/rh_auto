# Migração para Next.js + Vercel (sem Python)

Data: 2026-12-11 · Status: aprovado

## Intenção

O sistema de RH da Motomar roda hoje como app Flask (Python) hospedado no
Render, com front em HTML/Jinja. O objetivo é tirar todo o Python, reescrever
o back-end em JavaScript, refazer o front em Next.js e hospedar na Vercel.

## Objetivos

- Zero Python no repositório.
- Um único app Next.js (App Router, JavaScript, não TypeScript) na raiz do
  repositório, publicado na Vercel a partir do GitHub.
- Mesmas funcionalidades e mesmas URLs de página: `/`, `/cadastro`,
  `/curriculo`, `/desligamento`, `/login-google`, `/oauth2callback`,
  `/logout-google`.
- Mesmo visual (paleta, fonte Archivo, layout, sidebar) das páginas atuais.

## Não-objetivos

- Trocar o banco: **o Firebase (Firestore) continua** (decisão do usuário).
  Coleções `vendedores`, `curriculos`, `desligamento`, `contratacoes`
  permanecem com o mesmo formato de documento.
- Adicionar login às páginas que hoje são abertas (bônus, cadastro,
  desligamento).
- Mudar regras de negócio, prompts ou modelo de IA.

## Anti-objetivos

- Quebrar o fluxo externo que grava `desligamento`/`contratacoes` no Firebase.
- Alterar o formato dos documentos no Firestore (o que já existe tem que
  continuar sendo lido).
- Gravar no Firebase de produção durante testes sem autorização explícita.

## Restrições

- Vercel não tem disco persistente: nada pode depender de salvar arquivo
  entre requisições.
- Corpo de requisição das funções da Vercel: ~4,5 MB.
- Duração máxima das funções: usar `maxDuration = 300` nas rotas de IA/Gmail.
- Credenciais vêm de variáveis de ambiente (não há `credentials.json` nem
  `firebase-credentials.json` no deploy).

## Abordagens consideradas

| Abordagem | Trade-off | Decisão |
|---|---|---|
| Next.js único (páginas + Route Handlers) na Vercel | Um deploy, mesmo domínio, cookies simples | **Escolhida** |
| Front Next na Vercel + API Node separada | Dois deploys, CORS, cookie entre domínios | Descartada |
| Banco no Supabase (total ou híbrido) | Exigiria migrar dados e o fluxo externo do Forms | Descartada pelo usuário |

## Decisões de como fazer

- **Firestore**: `firebase-admin` em Node. Credencial por
  `FIREBASE_SERVICE_ACCOUNT` (JSON inteiro ou em base64). Em dev local,
  aceita também `FIREBASE_CREDENTIALS_PATH` (o `.env` atual).
- **IA**: Vercel AI SDK (`ai` + `@ai-sdk/google`), modelo
  `gemini-3.5-flash-lite`, chave `GEMINI_API_KEY`. Os agentes com
  ferramentas (bônus e comandos) usam tool calling do SDK com as mesmas
  ferramentas: adicionar, consultar, editar e excluir vendedor.
- **Login Google**: mesmo fluxo OAuth 2.0 web (escopos openid, email,
  profile, gmail.readonly, `access_type=offline`, PKCE). Sessão em cookie
  criptografado e HttpOnly (`iron-session`), com `SESSION_SECRET`. Cliente
  OAuth por `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`. URL pública por
  `APP_BASE_URL` (fallback: URL de produção da Vercel; local:
  `http://localhost:3000`). Gmail acessado pela API REST com `fetch`.
- **PDF do relatório de bônus**: `pdf-lib`, mesmo layout do `fpdf2`.
- **PDFs de vendas (bônus)**: upload e processamento viram um passo só. Os
  PDFs vão direto ao Gemini como arquivos (ele lê tabelas nativamente),
  cada um identificado pelo nome do arquivo e pela categoria que o Python
  usava (metas: "vendas de motos por equipes"; vendas: "comissoes" +
  "pagamento"/"pagar"; outros). Limite total de ~4 MB por envio, validado
  no navegador e no servidor.
- **Currículos do Gmail**: texto extraído com `unpdf`; importação
  paralelizada com limite de concorrência.
- **Front**: páginas React (App Router). O CSS atual é reaproveitado. Chart.js,
  ícones (lucide) e html2pdf deixam de vir de CDN e viram pacotes npm.
  Fonte Archivo via `next/font/google`.
- **Logs**: `console.error` (logs da Vercel) no lugar de `erro_motomar.log`.
- **Removidos**: `BACK/`, `main.py`, `requirements.txt`, `FRONT/`, módulo
  Pinecone (não usado), fluxo desktop `conect_gmail.py` (não usado).

## Contrato da API (JSON)

| Método e rota | Substitui | Retorno |
|---|---|---|
| `GET /api/vendedores?nome=` | `/buscar`, listagem | `{ vendedores }` |
| `POST /api/vendedores` | `/cadastrar` | `{ vendedores }` (do nome cadastrado) |
| `POST /api/comando` | `/llm` | `{ resultado, vendedores }` |
| `POST /api/processar-pdfs` (multipart) | `/upload-pdf` + `/processar-pdfs` | `{ resultado, vendedores }` |
| `GET /exportar-pdf` | igual | PDF |
| `POST /push?quant_curriculo=` | igual | igual ao atual |
| `GET /buscar-curriculos` | igual | igual ao atual |
| `GET /curriculo/[id]/pdf` | igual | PDF |
| `POST /analise` | igual | igual ao atual |
| `GET /api/desligamentos`, `GET /api/contratacoes` | igual | igual ao atual |
| `GET /api/sessao` | Jinja `usuario` | `{ usuario }` ou 401 |

## Deixado para quem implementa

- Estrutura interna de componentes e divisão do CSS.
- Testes: unitários (node:test) para regras puras: cálculo de bônus, filtro
  de assunto do Gmail, busca de anexos PDF e geração do PDF do relatório.
- Verificação local com o Firebase real apenas em leitura.

## Deploy (feito pelo usuário, com passo a passo)

1. Importar o repositório na Vercel.
2. Variáveis: `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT`,
   `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`,
   `APP_BASE_URL`.
3. No Google Cloud, cadastrar `APP_BASE_URL/oauth2callback` como URI de
   redirecionamento autorizado.
