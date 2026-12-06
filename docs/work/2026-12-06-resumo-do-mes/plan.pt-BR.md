---
item: 2026-12-06-resumo-do-mes
stage: plan
status: accepted
date: 2026-12-06
source: plan.md
approver: Eduardo Galbiati
---

# Plano: Resumo do mês

Este plano constrói a spec assinada (R1–R12): uma tela Resumo (`#/resumo`) que lista, para o mês atual, quanto foi gasto em cada categoria (inclusive as sem meta e uma linha `Sem categoria`), com o mesmo status de meta de Metas e um total igual ao `Total do mês` de Despesas. Premissa: as perguntas abertas D1–D6 da spec seguem as respostas **Recomendado:** (linhas por valor, do maior para o menor; sem coluna de participação; frações de centavo fora do escopo; total R$ 614,55; versão `0.3.0`; entrada `Resumo` com o ícone `◔`, por último no menu).

## Arquivos que mudam

**Novos**

- `src/summary.js`: `monthSummary(expenses, categories, goals, month)` devolve `{ rows, totalCents }`, sem DOM. Reusa `cents`, `monthSpent`, `goalStatus` e `validGoals` de `src/goals.js`, acrescenta a linha `Sem categoria` para despesas órfãs e ordena as linhas (ordenação estável, do maior para o menor, `Sem categoria` por último).
- `src/views/summary.js`: `renderSummary(root, store, ctx)`, a tela Resumo. Tem o cabeçalho `page-head` com `Resumo do mês`, `monthLabel(ctx.month)` e o cartão `summary-total`, mais a `summary-list` com um `summary-row` por linha (`summary-spent`, e `summary-status` quando há status). Não tem formulários nem botões e nunca grava no store.
- `tests/summary.test.js`: testes unitários de `monthSummary`.
- `tests/summary-view.test.js`: testes da tela Resumo via `mountApp`, comparados com Despesas e Metas.

**Alterados**

- `src/goals.js`: exporta `STATUS_TEXT` (`ok` → `Dentro da meta`, `near` → `Perto do limite`, `over` → `Acima da meta`).
- `src/views/goals.js`: remove o `STATUS_TEXT` local e passa a importá-lo de `src/goals.js`. O HTML gerado não muda.
- `src/app.js`: importa `renderSummary` e acrescenta a entrada `resumo` (rótulo `Resumo`, ícone `◔`) por último em `ROUTES`. O comentário do topo passa a citar `#/resumo`.
- `src/style.css`: só regras novas (`.summary-list`, `.summary-row`, `.summary-spent`). O status reusa as regras existentes de `.goal-status` (D2).
- `README.md`: a seção "How it is built" passa a citar a tela Resumo e `src/summary.js`.
- `CHANGELOG.md`: uma entrada `0.3.0` descrevendo a tela Resumo.
- `package.json`: só a versão `0.3.0`, sem dependência nova (R11).

**Não mudam** (R10, R11): `src/store.js`, `src/format.js`, `src/views/expenses.js`, `src/views/categories.js`, `src/main.js`, todos os arquivos que já existem em `tests/` e `.github/workflows/`.

## Ordem do trabalho

Cada passo é uma issue, e cada um depende do anterior.

1. **Conta do resumo do mês e texto de status compartilhado** (R2, R3, R4, R6, R7, R8, R10).
   - Mover `STATUS_TEXT` de `src/views/goals.js` para `src/goals.js` como export, e importá-lo em `src/views/goals.js`.
   - Criar `src/summary.js` com `monthSummary` como a spec descreve. Todo valor fica em centavos inteiros (`cents(monthSpent(...))`), e `totalCents` é a soma das linhas. As despesas órfãs (`categoryId` fora de `categories`, mês igual a `month`) vão para uma linha `{ id: null, name: 'Sem categoria', color: '#64748b', status: null }`, que só entra quando o valor é maior que zero. `goals` pode ser `undefined` (estado da 0.1.0), e `validGoals` já trata esse caso.
   - Adicionar `tests/summary.test.js`.
2. **Tela Resumo e rota** (R1, R4, R5, R6, R7, R8, R9, R10).
   - Criar `src/views/summary.js`. A view lê `store.expenses()`, `store.categories()` e `store.goals()` e chama `monthSummary` com `ctx.month`. O total mostra `formatMoney(totalCents / 100)`, nunca uma soma em float própria. Cada linha leva `data-category` (ou `data-uncategorized`), e o elemento de status leva `data-status` e `STATUS_TEXT[status]`. Todo nome e cor passa por `escapeHtml`.
   - Acrescentar a rota `resumo` em `ROUTES` em `src/app.js` e as regras de CSS.
   - Adicionar `tests/summary-view.test.js`.
3. **Documentos e release** (R11, R12).
   - Atualizar o `README.md`, adicionar a entrada `0.3.0` no `CHANGELOG.md` e subir o `package.json` para `0.3.0`.
   - Abrir o pull request para `main` e conferir que o CI está verde (`npm test`, `npm run build`) e que os arquivos listados como não alterados não têm diff.
   - Depois do merge, criar a tag `v0.3.0` em `main`. O workflow Deploy testa, gera o build e publica no GitHub Pages.

**D1. Três issues, um pull request?**
**Recomendado:** sim. As três issues são feitas em ordem numa branch, e um pull request para `main` fecha todas, como Metas na 0.2.0. Cada passo deixa o `npm test` verde, então a branch pode ser revisada commit a commit.

## Riscos

- **Totais que diferem por um centavo (R4).** Despesas soma os valores brutos em float (`src/views/expenses.js`), e o resumo soma centavos inteiros por categoria.
  *Mitigação:* para valores em centavos inteiros, as duas contas dão o mesmo número. `tests/summary-view.test.js` compara o texto do `summary-total` com o texto do `month-total` de Despesas, com os dados de exemplo, depois de incluir e depois de remover uma despesa. Quem revisa confere que `src/views/summary.js` só formata `totalCents / 100`.
- **Valores com fração de centavo.** `store.addExpense` aceita, por exemplo, `10.005`, e aí o arredondamento por categoria pode diferir do arredondamento do mês em R$ 0,01.
  *Mitigação:* fora do escopo (D3 da spec). Os testes usam valores em centavos inteiros, e a limitação continua registrada na spec. O próximo passo é um item de correção que arredonda os valores em `addExpense`.
- **Mexer na view de Metas (R6, R11).** Mover `STATUS_TEXT` altera `src/views/goals.js`.
  *Mitigação:* o diff ali é só a constante removida e o import. `tests/goals-view.test.js` passa sem edição, e quem revisa confere que o diff de Metas tem só essas duas linhas.
- **Menu e rota padrão (R1, R11).** Uma entrada nova em `ROUTES` muda o menu.
  *Mitigação:* a entrada vai por último, então `ROUTES[0]` continua sendo Despesas. `tests/app.test.js` tira os rótulos de `ROUTES` e passa sem edição, e um teste de view abre o app sem hash e confere Despesas.
- **Listeners de `hashchange` acumulando nos testes.** `mountApp` adiciona um listener global a cada montagem.
  *Mitigação:* D3.
- **Injeção por nomes e cores de categoria.** Quem usa o app digita esses valores.
  *Mitigação:* `escapeHtml` em toda interpolação. Um teste de view adiciona uma categoria chamada `<img src=x onerror=alert(1)>` e confere que nenhum elemento `img` aparece.
- **Estados salvos antigos e gravações (R10).** Um estado da 0.1.0 não tem o campo `goals`, e uma renderização que gravasse alteraria os dados salvos.
  *Mitigação:* `monthSummary` passa por `validGoals`, que aceita `undefined`. Um teste carrega um JSON no formato da 0.1.0 e abre `#/resumo`, e outro espia `setItem` durante a renderização do Resumo e espera zero chamadas.
- **Despesas órfãs (R7).** O store não tem `removeCategory`, então uma órfã só aparece com um `localStorage` editado à mão.
  *Mitigação:* um teste carrega um estado com uma despesa de dezembro de R$ 10,00 na categoria `gone`.
- **Virada do mês em UTC.** `currentMonth` usa `toISOString()`.
  *Mitigação:* o Resumo usa o mesmo `ctx.month` de todas as telas, e os testes fixam `today = new Date('2026-12-06T12:00:00Z')`, como `tests/app.test.js`.
- **Sem comando de captura de tela.** O projeto não tem ferramenta de captura.
  *Mitigação:* o mockup da spec descreve a tela, e depois da release o dono confere o app publicado com os números de R2 e R4.

**D2. Como o status no Resumo ganha suas cores?**
**Recomendado:** o elemento `summary-status` também recebe a classe `goal-status`, para que as regras existentes `.goal-status[data-status=…]` o pintem igual a Metas, sem CSS novo de status. O `data-testid` continua `summary-status`, como a spec define.

**D3. Como os testes de view reabrem a tela depois de uma mudança?**
**Recomendado:** cada teste monta o app com um objeto `location` próprio. Para trocar de tela, o teste altera `location.hash` e chama o `show()` que `mountApp` devolve, em vez de disparar `hashchange`. É o que `tests/goals-view.test.js` já faz, e isso evita a interferência dos listeners de testes anteriores.

## Prova

`npm test` roda todas as verificações abaixo. O CI roda no pull request, e o workflow Deploy roda de novo na tag.

- **R1:** `summary-view.test.js` abre `#/resumo` e confere que o `h1` é `Resumo do mês`, que a página mostra `dezembro de 2026` e que `[data-route="resumo"]` tem a classe `active`. Sem hash, o app continua abrindo Despesas, e a última entrada de `ROUTES` é `resumo` / `Resumo`.
- **R2:** em `summary.test.js`, os dados de exemplo em `2026-12` dão quatro linhas: Alimentação 33490, Casa 18675, Lazer 6400 e Transporte 2890 centavos. Na tela, quatro `summary-row` com `R$ 334,90`, `R$ 186,75`, `R$ 64,00` e `R$ 28,90`. Uma categoria nova sem despesa mostra `R$ 0,00`.
- **R3:** Transporte dá 2890 centavos, não 23890 (a Gasolina de novembro fica de fora), e Casa dá 18675, não 198675.
- **R4:** `totalCents` é 61455 e igual à soma das linhas. Na tela, `summary-total` contém `Total do mês` e o mesmo texto do `month-total` de Despesas (`R$ 614,55`), também depois de incluir e de remover uma despesa.
- **R5:** para cada categoria com meta, o texto de `summary-spent` é igual ao `strong` do seu `goal-spent` em Metas, para o mesmo store e o mesmo dia.
- **R6:** `data-status` é `ok` / `near` / `over` para Alimentação / Lazer / Transporte, com os textos `Dentro da meta` / `Perto do limite` / `Acima da meta`. Casa não tem `summary-status`. Um teste unitário com metas `{ home: -5, gone: 10 }` dá `status: null` em todas as linhas.
- **R7:** um estado com uma despesa de dezembro de R$ 10,00 em `gone` mostra uma última linha `[data-uncategorized]` chamada `Sem categoria`, com `R$ 10,00` e sem status, e um total R$ 10,00 acima do total de Despesas sem essa despesa. Com os dados de exemplo essa linha não aparece.
- **R8:** a ordem de `data-category` é `food`, `home`, `leisure`, `transport`. Um teste unitário com dois valores iguais mantém a ordem salva e põe `Sem categoria` por último mesmo quando é o maior valor.
- **R9:** em Despesas, o formulário inclui uma despesa de R$ 45,00 em Lazer com data 2026-12-06. Em `#/resumo`, Lazer mostra `R$ 109,00`, `over`, e o total `R$ 659,55`. Depois de removê-la pelo botão em Despesas, os valores voltam aos de R2.
- **R10:** um spy em `storage.setItem` registra zero chamadas enquanto o Resumo renderiza. Um estado no formato da 0.1.0 (sem `goals`) abre `#/resumo` com todas as categorias e nenhum `summary-status`. O diff de `src/store.js` é vazio.
- **R11:** todos os arquivos que já existem em `tests/` passam sem diff no PR, o CI roda `npm test` e `npm run build` verdes, e o diff do `package.json` é só a versão.
- **R12:** o `CHANGELOG.md` tem a entrada `0.3.0` do Resumo, a tag `v0.3.0` está em `main`, e o run do Deploy fica verde e publica a release. O dono abre o `#/resumo` publicado e vê as linhas de R2 e o total de R$ 614,55.

## Progresso

| Passo | Status | Run | Commit / PR | Issue |
|---|---|---|---|---|
| 1. Conta do resumo do mês e texto de status compartilhado | não iniciado |  |  |  |
| 2. Tela Resumo e rota | não iniciado |  |  |  |
| 3. Documentos e release | não iniciado |  |  |  |
