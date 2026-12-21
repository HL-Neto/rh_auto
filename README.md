# RH Motomar

## Acesso pelo Portal

O RH não tem login próprio. Toda rota fica atrás de uma conferência de acesso feita pelo Portal.

- **Como entrar:** pelo Portal, no cartão "RH Motomar". O Portal gera um passe de uso único (vale 60 segundos) e devolve a pessoa ao RH.
- **Quem entra:** quem está no setor RH, tem a caixinha RH marcada no painel de administração e não está bloqueado.
- **Conferência contínua:** a cada 60 segundos o RH confere de novo no banco. Se o setor ou a permissão mudaram, a pessoa é recusada na hora. Se o banco ficar fora do ar, o acesso é tolerado por até 5 minutos desde a última conferência boa.
- **Sair:** `/sair` encerra o acesso ao RH e volta ao Portal.

### Variáveis do Render

| Variável | Para que serve |
|---|---|
| `SUPABASE_URL` | Endereço do Supabase do chat |
| `SUPABASE_ANON_KEY` | Chave pública (anon) do Supabase |
| `RH_CHAVE_SISTEMA` | Chave do sistema RH, gerada no painel (tela Sistemas, sistema RH) |
| `PORTAL_URL` | Endereço do Portal (ex.: `https://portal.exemplo.com`) |

Sem alguma delas, o RH fica fechado para todo mundo.

**Health Check do Render:** se o "Health Check Path" do serviço for `/`, ele agora recebe 302/401 (a página pede entrada). Aponte-o para um arquivo estático, por exemplo `/static/motomar_rh.svg`, que responde 200 sem login.

O login do Google continua existindo, só para a parte de currículos (Gmail).

### Testes

```
python -m unittest BACK.acesso.test_porteiro -v
```
