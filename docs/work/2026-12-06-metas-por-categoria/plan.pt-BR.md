---
item: 2026-12-06-metas-por-categoria
stage: plan
status: draft
date: 2026-12-06
source: plan.md
---

# Plano: Metas por categoria

Este plano constrói a spec aprovada (R1–R13): uma tela Metas com uma meta mensal fixa por categoria, o valor gasto no mês atual e uma barra de progresso com três estados. Premissa: as questões abertas D1–D5 da spec seguem as respostas **Recomendado:** (sem confirmação ao remover, valor gasto mostrado em `Sem meta`, versão `0.2.0`, total de R$ 614,55, ícone `◎`).

## Arquivos que mudam

**Novos**

- `src/goals.js`: aritmética pura das metas, sem DOM. Tem `monthSpent(expenses, categoryId, month)`, `goalStatus(spent, goal)`, `goalPercent(spent, goal)` e `validGoals(goals, categories)`. Esta última mantém só as entradas cuja chave é uma categoria existente e cujo valor é um número finito > 0.
- `src/views/goals.js`: `renderGoals(root, store, ctx)`, a tela Metas. Tem o cabeçalho, as linhas de meta com a barra, a seção `Sem meta` e os formulários de definir / alterar / remover.
- `tests/goals.test.js`: testes unitários de `src/goals.js`.
- `tests/store-goals.test.js`: testes do store para as metas (ver D2).
- `tests/goals-view.test.js`: testes da tela Metas via `mountApp`.

**Alterados**

- `src/store.js`: ganha `SEED.goals` e os métodos `goals()`, `goal(categoryId)`, `setGoal(categoryId, amount)` e `removeGoal(categoryId)`, além de um comentário no topo descrevendo o formato de `goals`. `load()`, `save()`, a chave `craftorio-demo:v1` e os métodos existentes não mudam.
- `src/app.js`: ganha uma terceira entrada em `ROUTES` (`metas`, rótulo `Metas`, ícone `◎`) e o import de `renderGoals`. O comentário do topo passa a citar `#/metas`.
- `src/style.css`: só regras novas (`.goal-list`, `.bar`, `.bar > span`, as cores de `near` / `over` e `.over-label`).
- `README.md`: a seção "How it is built" cita a tela Metas e `src/goals.js`.
- `CHANGELOG.md`: uma entrada `0.2.0`, avisando que navegadores com dados salvos começam sem metas.
- `package.json`: versão `0.2.0`. O `src/main.js` já a mostra no menu como `v${__APP_VERSION__}`.

**Não mudam** (R12): `src/views/expenses.js`, `src/views/categories.js`, `src/format.js`, `src/main.js`, `tests/app.test.js`, `tests/store.test.js` e `.github/workflows/`.

**D2. Os testes de metas do store vão para um arquivo novo ou para blocos `it` novos em `tests/store.test.js`?**
**Recomendado:** um arquivo novo, `tests/store-goals.test.js`. O R12 diz que `tests/store.test.js` passa "sem ser editado", e um arquivo novo deixa o diff dele vazio, o que é fácil de conferir na revisão. O R12 permite arquivos novos, então isso só muda o lugar que a lista de testes da spec indica.

## Ordem do trabalho

Os passos 1 e 2 não dependem um do outro. O passo 3 precisa dos dois, o passo 4 precisa do 3, e o passo 5 fecha o item. Cada passo é uma issue.

1. **Aritmética das metas** (R5, R6). Criar `src/goals.js`:
   - `monthSpent` reaproveita `monthOf` de `src/format.js`.
   - `goalStatus` compara centavos inteiros (`Math.round(x * 100)`): `over` se gasto > meta, `near` se gasto × 100 ≥ meta × 80, senão `ok`.
   - `goalPercent` arredonda para baixo com `Math.floor`.
   - `validGoals` filtra as metas como descrito acima.

   Criar `tests/goals.test.js`.
2. **Metas no store** (R2, R3, R4, R9, R10, R11). Em `src/store.js`:
   - Adicionar `SEED.goals = { food: 800, leisure: 70, transport: 25 }`.
   - Adicionar os quatro métodos da tabela da spec. Toda leitura usa `state.goals ?? {}`.
   - `setGoal` cria o campo quando ele falta e lança `Informe um valor de meta maior que zero.` ou `Categoria desconhecida.`.
   - `removeGoal` nunca mexe nas despesas.

   Criar `tests/store-goals.test.js`.
3. **Tela Metas, só leitura** (R1, R5, R6, listagem do R7, R8, R11). Adicionar a rota em `src/app.js` e criar `src/views/goals.js` com:
   - o cabeçalho `page-head` com `monthLabel(ctx.month)`;
   - as linhas de meta (`goal-row`, `goal-spent`, a porcentagem, a barra `progressbar` e `Acima da meta`);
   - o texto `no-goals`, `Nenhuma meta definida.`;
   - a lista `Sem meta`, com o valor gasto no mês por cada categoria.

   Só aparecem as metas que passam por `validGoals`. Todo texto que vem dos dados passa por `escapeHtml`. Adicionar as regras novas em `src/style.css` e escrever os primeiros testes em `tests/goals-view.test.js`.
4. **Definir, alterar e remover na tela** (R2, R3, R4, formulário do R7).
   - O `goal-form` de cada linha de `Sem meta` tem o botão `Definir meta`.
   - `Alterar` troca os botões da linha pelo mesmo formulário, já preenchido, com `Salvar` / `Cancelar`.
   - `Remover` age na hora, sem confirmação.
   - A mensagem de erro do store aparece no `p.form-error[role="alert"]` daquela linha.
   - A tela se redesenha depois de cada ação.

   Completar `tests/goals-view.test.js`.
5. **Documentos e release** (R13, R12).
   - Atualizar o `README.md`, adicionar a entrada no `CHANGELOG.md` e subir o `package.json` para `0.2.0`.
   - Abrir o pull request para `main` e conferir que o CI passa (`npm test`, `npm run build`) e que os arquivos listados como não alterados não têm diff.
   - Depois do merge, criar a tag `v0.2.0` em `main`. O workflow Deploy publica no GitHub Pages.

**D1. Cinco issues, um pull request?**
**Recomendado:** sim. As cinco issues são feitas em ordem num único branch, e um único pull request para `main` fecha todas, como o R13 pede. Os passos 1 e 2 podem ser feitos em paralelo nesse branch, porque mexem em arquivos diferentes.

## Riscos

- **Dados salvos pela 0.1.0 (R10).** Quem já usou a demo publicada tem um estado salvo sem o campo `goals`, e o `load()` o devolve como está.
  *Mitigação:* toda leitura de meta usa `state.goals ?? {}`, e o `setGoal` cria o campo. Um teste do store carrega um JSON no formato da 0.1.0 e confere que as categorias e as despesas estão intactas e não foram misturadas com o seed. Depois define uma meta e confere que o JSON salvo mantém todo o resto.
- **Um formato salvo que código futuro vai ler.** Guardar as metas como um mapa dentro de `craftorio-demo:v1` é uma decisão sem volta (ver a spec).
  *Mitigação:* o formato é escrito num lugar só, `src/store.js`, e descrito num comentário no topo do arquivo. Um teste do store fixa o JSON salvo exato.
- **Um valor de `goals` quebrado ou adulterado** (uma string, números negativos, ids desconhecidos).
  *Mitigação:* a tela só usa `validGoals(...)`. Testes unitários passam para ela uma string, `-5`, `NaN` e um id de categoria desconhecido.
- **Ponto flutuante em 80% e 100%.**
  *Mitigação:* o `goalStatus` compara centavos inteiros. Os casos de fronteira do R6 (639.99, 640, 800 e 800.01 contra 800) são testes unitários.
- **`aria-valuenow` acima de `aria-valuemax`.** A spec define `aria-valuemax="100"` e `aria-valuenow` igual à porcentagem. Para Transporte isso dá 115, fora da faixa que o ARIA espera.
  *Mitigação:* D3.
- **O campo numérico e a vírgula decimal.** O `value` de um `input type="number"` só aceita ponto. O `800,00` do mockup é como o navegador exibe o valor.
  *Mitigação:* o formulário é preenchido com `String(goal)` (por exemplo `800` ou `800.5`), e o store já converte com `Number(...)`. Um teste da tela altera uma meta para `800.5`.
- **Regressões em Despesas e Categorias (R12).**
  *Mitigação:* os testes existentes não são tocados (D2), o CSS só ganha regras com classes novas, e a revisão do PR confere que os arquivos listados como não alterados não têm diff.
- **Listeners de `hashchange` se acumulando nos testes.** O `mountApp` adiciona um listener global toda vez que monta a tela.
  *Mitigação:* os testes da tela redesenham com o `show()` que o `mountApp` devolve (para o R8), em vez de disparar `hashchange`.
- **As metas de exemplo só fazem sentido em dezembro de 2026, e a virada do mês segue o UTC.** Os dois pontos foram aceitos pela D8 da intent e pela spec.
  *Mitigação:* os testes fixam `today = new Date('2026-12-06T12:00:00Z')`, como `tests/app.test.js` faz, e Metas usa o mesmo `ctx.month` que Despesas.
- **Não há comando de screenshot.** O projeto não tem ferramenta de captura.
  *Mitigação:* o pull request leva uma captura de Metas com os dados de exemplo, feita à mão (ver Prova).

**D3. O que vai em `aria-valuenow` e `aria-valuetext` quando o gasto passa da meta?**
**Recomendado:** `aria-valuenow` recebe a porcentagem limitada a 100, e `aria-valuetext` recebe a porcentagem real (por exemplo `115% da meta`). O texto visível, o `data-status` e a largura do preenchimento continuam como o R6 diz. É um pequeno ajuste no texto do R6, para o dono confirmar no Accept plan.

## Prova

O `npm test` roda todas as verificações abaixo. O CI roda no pull request, e o workflow Deploy roda de novo na tag.

- **R1:** `goals-view.test.js` abre `#/metas` e confere que o `h1` é `Metas` e que `[data-route="metas"]` tem a classe `active`. O teste "lists every route" de `app.test.js` passa sem mudança.
- **R2:**
  - Em `store-goals.test.js`, `setGoal('home', 800)` e `setGoal('home', '800.5')` salvam a meta. `''`, `0` e `-1` lançam `Informe um valor de meta maior que zero.`, e `'nope'` lança `Categoria desconhecida.`.
  - Em `goals-view.test.js`, `Definir meta` com `800` em Casa transforma Casa numa linha de meta. Com `0`, a linha mostra o alerta e Casa continua em `Sem meta`.
- **R3:** `Alterar` em Alimentação abre o campo preenchido com `800`, e salvar `900` mostra `R$ 334,90 de R$ 900,00`. Um valor inválido mostra o alerta e mantém a meta em 800.
- **R4:** `Remover` em Lazer leva Lazer para `Sem meta`, e o tamanho de `store.expenses()` não muda. O teste do store confere o mesmo.
- **R5:** em `goals.test.js`, `monthSpent` de Transporte em `2026-12` dá 28.9 (a despesa de novembro não entra). A tela mostra `R$ 334,90 de R$ 800,00` no `goal-spent` de Alimentação.
- **R6:**
  - Em `goals.test.js`: os cinco casos do R6, mais `goalPercent(64, 70)` → 91 e `goalPercent(28.9, 25)` → 115.
  - Na tela: o `data-status` é `ok` / `near` / `over` para Alimentação / Lazer / Transporte, e o preenchimento da barra de Transporte tem largura `100%`. `Acima da meta` aparece só na linha de Transporte. Os valores ARIA seguem a D3.
- **R7:** Casa aparece numa `no-goal-row` com `R$ 186,75`. Depois de removidas todas as metas, `no-goals` mostra `Nenhuma meta definida.`.
- **R8:** depois de `store.addExpense` (Lazer, R$ 10,00 em 2026-12-06) e `show()`, Lazer mostra `R$ 74,00 de R$ 70,00`, `105%`, `over`.
- **R9:** um segundo `createStore` sobre o mesmo storage em memória devolve as mesmas metas.
- **R10:** o teste do store com o estado no formato da 0.1.0 (ver Riscos). Na tela, todas as categorias aparecem em `Sem meta`.
- **R11:** um store novo tem as três metas de exemplo, e o `reset()` as traz de volta depois de um `removeGoal`. A tela mostra as linhas com 41% / 91% / 115%, e Casa em `Sem meta`.
- **R12:** `tests/app.test.js` e `tests/store.test.js` passam sem diff no PR. `src/views/expenses.js` e `src/views/categories.js` também não têm diff.
- **R13:** o CI passa no pull request, o `package.json` está em `0.2.0`, o `CHANGELOG.md` tem a entrada `0.2.0`, a tag `v0.2.0` está em `main` e o Deploy publica a release. A descrição do PR traz uma captura de `#/metas` feita à mão a partir do `npm run dev` em dezembro de 2026, mostrando as três cores e Casa em `Sem meta`.

## Progress

Acrescentada à mão em 06/12/2026: o plano foi escrito sem esta tabela, então o registro da run foi só para o `test.md`. Os cinco passos rodaram juntos numa run e saíram na v0.2.0.

| Passo | Status | Run | Commit / PR | Issue |
|---|---|---|---|---|
| 1. Aritmética das metas | feito | 20261206-101135-112ae359 | ee2e7c1 | #1 |
| 2. Metas no store | feito | 20261206-101135-112ae359 | ee2e7c1 | #2 |
| 3. Tela Metas, só leitura | feito | 20261206-101135-112ae359 | ee2e7c1 | #3 |
| 4. Definir, alterar e remover na tela | feito | 20261206-101135-112ae359 | ee2e7c1 | #4 |
| 5. Documentos e release | feito | 20261206-101135-112ae359 | ee2e7c1 | #5 |
