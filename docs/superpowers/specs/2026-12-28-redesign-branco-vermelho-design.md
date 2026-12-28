# Redesign do site do RH: branco e vermelho

Data: 2026-12-28 · Aprovado pelo usuário ("faça") na conversa.

## Intenção

Primeira etapa de uma grande atualização: o RH abre o sistema e vê algo limpo, profissional e moderno.
A aparência é refeita do zero, com fundo branco, vermelho e fontes finas e elegantes.

## Objetivos

- Nova aparência nas telas Bônus (`/`), Novo vendedor (`/cadastro`), Triagem de currículos (`/curriculo`),
  TurnOver (`/desligamento`) e Login necessário (`login_erro.html`).
- Animações discretas: entrada suave dos blocos, números contando até o valor, gráficos crescendo,
  efeitos discretos ao passar o mouse e uma tela de carregamento nova.
- O celular continua funcionando, com o menu virando uma faixa no topo.

## Não-objetivos

- Mudar a organização das telas: o menu lateral com os mesmos 4 itens e os blocos na mesma ordem continuam.
- Mexer no back (`BACK/`, `main.py`). Animação não exige mudança no back.
- A página "Acesso ao RH não liberado", que o porteiro monta no back, fica como está.

## Anti-objetivos (seria fracasso mesmo "funcionando")

- Algum formulário, botão, rota, filtro, modal, gráfico ou exportação para de funcionar.
- Texto ilegível no branco, por exemplo gráficos ainda com as cores do tema escuro.
- Visual carregado: vermelho em excesso, sombras pesadas, fontes grossas.

## Restrições

- Mesmas rotas, mesmos `action`/`method`/`name` dos formulários e os mesmos `id`s e classes que o JavaScript
  das páginas usa.
- Templates Jinja continuam como são (`{% include "_conta_logada.html" %}`, variáveis, `if`/`for`).
- Flask serve `FRONT/` como templates e `FRONT/static/` em `/static`.

## Abordagens

1. **Novo visual com a mesma organização** (escolhida): cada tela mantém o que tem e onde está, e
   todo o visual muda (cores, fontes, espaçamento, cartões, tabelas, gráficos, animações). É o menor
   risco nas telas com muito JavaScript, como o TurnOver.
2. **Reorganizar as telas** (por exemplo, trocar o menu lateral por um no topo ou reordenar os blocos):
   uma mudança maior e mais arriscada, sem pedido para isso.

## Decisões de design (como apresentadas e aprovadas)

- Fundo branco, linhas finas de 1px entre os cartões, quase nenhuma sombra.
- Vermelho do logo, `#E8232A`, usado com moderação: item ativo do menu, botão principal, números de
  destaque e a linha principal dos gráficos.
- Fontes: Jost Light para títulos e números grandes, e Inter peso 300–400 para textos e tabelas.
  Rótulos pequenos em caixa alta, com letras espaçadas.
- Gráficos em vermelho e tons de cinza no lugar das 14 cores atuais, com cada categoria ainda distinguível.

## Escolhas do construtor (decididas por mim, não pelo usuário)

- Base comum em `FRONT/static/`: um CSS com as variáveis e os componentes compartilhados (menu lateral,
  cabeçalho da página, cartões, botões, campos, tabelas, carregamento, avisos) e um JS pequeno de
  animações (entrada dos blocos, contagem dos números). O estilo específico de cada tela continua
  dentro da própria página, reescrito.
- As cores dos gráficos passam a sair de uma paleta única definida na base comum.
- Animações respeitam `prefers-reduced-motion`.
