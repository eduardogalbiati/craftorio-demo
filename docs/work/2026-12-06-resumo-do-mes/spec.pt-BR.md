---
item: 2026-12-06-resumo-do-mes
stage: spec
status: signed off
date: 2026-12-06
source: spec.md
approver: Eduardo Galbiati
---

# Spec: Resumo do mês

## Requisitos

**R1. Uma tela Resumo pode ser aberta pelo menu lateral.** `ROUTES` em `src/app.js` ganha uma última entrada com caminho `resumo` e rótulo `Resumo`. Abrir `#/resumo` mostra uma página cujo `h1` é `Resumo do mês`, com o nome do mês (`dezembro de 2026` em 2026-12-06), e marca o link `resumo` do menu como `active`. Abrir o app sem hash continua abrindo Despesas.

**R2. Toda categoria aparece com o quanto foi gasto nela no mês atual.** Há uma `summary-row` por categoria do store, inclusive as categorias sem despesa no mês, que mostram `R$ 0,00`. Com os dados de exemplo em 2026-12-06: Alimentação R$ 334,90, Casa R$ 186,75, Lazer R$ 64,00, Transporte R$ 28,90.

**R3. Só o mês atual conta.** O mês é o que `mountApp` passa para todas as telas (`ctx.month`), com a mesma regra de Despesas e Metas (`monthOf(date) === month`). Com os dados de exemplo, Transporte mostra R$ 28,90, não R$ 238,90 (a Gasolina de novembro fica fora), e Casa mostra R$ 186,75, não R$ 1.986,75.

**R4. O resumo soma o total do mês de Despesas.** A tela mostra um cartão de total (`summary-total`) com o rótulo `Total do mês`. O texto dele é igual ao texto de `month-total` em Despesas para o mesmo store e o mesmo dia (R$ 614,55 com os dados de exemplo), e a soma dos valores das linhas em centavos inteiros é igual a esse total. Isso vale também depois de incluir ou remover uma despesa.

**R5. Uma categoria com meta mostra o mesmo valor que Metas.** Para toda categoria com meta válida, o texto de `summary-spent` na linha dela é igual ao valor de `goal-spent` (o `strong`) na linha dela em Metas, para o mesmo store e o mesmo dia.

**R6. Uma categoria com meta mostra a situação da meta, e uma categoria sem meta não mostra nenhuma.** As linhas das categorias em `validGoals(store.goals(), categories)` mostram um elemento `summary-status` com `data-status` igual a `goalStatus(spent, goal)` e o mesmo texto que Metas usa (`Dentro da meta`, `Perto do limite`, `Acima da meta`). Com os dados de exemplo: Alimentação `ok`, Lazer `near`, Transporte `over`. Casa, e qualquer categoria cuja meta salva seja inválida, não tem elemento `summary-status`.

**R7. As despesas de uma categoria que não existe vão para uma linha “Sem categoria”.** As despesas do mês cujo `categoryId` não está em `store.categories()` são somadas numa linha chamada `Sem categoria`, marcada com `data-uncategorized` e sem situação. A linha só aparece quando esse valor é maior que zero, e o R4 continua valendo. Teste: um estado salvo com uma despesa de dezembro de R$ 10,00 na categoria `gone` mostra `Sem categoria` R$ 10,00 e um total R$ 10,00 acima do total de Despesas sem ela.

**R8. As linhas ficam em ordem de valor gasto, do maior para o menor.** Os empates mantêm a ordem salva das categorias, e `Sem categoria` fica sempre por último. Com os dados de exemplo, a ordem é Alimentação, Casa, Lazer, Transporte.

**R9. O resumo mostra os dados mais recentes sempre que é aberto.** Depois de incluir em Despesas uma despesa de Lazer de R$ 45,00 com data 2026-12-06 e abrir `#/resumo`, Lazer mostra R$ 109,00 com situação `over` e o total mostra R$ 659,55. Depois de removê-la, os valores voltam aos do R2.

**R10. O resumo só lê os dados, e estados antigos continuam abrindo.** Mostrar a tela nunca chama `storage.setItem`, e a chave `craftorio-demo:v1` e o formato dela não mudam. Um estado salvo pela 0.1.0 (sem o campo `goals`) abre o Resumo sem erro, com todas as categorias listadas e nenhuma situação.

**R11. Nada mais muda.** Os testes atuais em `tests/` passam sem edição, `npm test` e `npm run build` passam na CI, e `package.json` não ganha dependência de produção.

**R12. A mudança é publicada.** O `CHANGELOG.md` tem uma entrada da release que descreve a tela Resumo, e a release sai como uma tag `vX.Y.Z` na `main` pelo workflow Deploy.

## Design

As decisões da intenção ficam como foram aceitas: uma tela própria em `ROUTES` (D1 da intenção), sem comparação com outro mês (D2), só o mês atual (D3), a situação da meta aparece (D4), as categorias sem gasto aparecem com R$ 0,00 (D5) e há uma linha `Sem categoria` (D6).

### Módulo novo: `src/summary.js` (sem DOM)

`monthSummary(expenses, categories, goals, month)` devolve `{ rows, totalCents }`:

- `rows`: um item por categoria, `{ id, name, color, spentCents, status }`. Nele, `spentCents = cents(monthSpent(expenses, c.id, month))`, e `status = goalStatus(spent, goal)` quando `c.id` está em `validGoals(goals, categories)`; senão é `null`.
- Se há despesas do mês com um `categoryId` que não está em `categories`, entra mais uma linha `{ id: null, name: 'Sem categoria', color: '#64748b', spentCents, status: null }` quando `spentCents > 0`.
- As linhas são ordenadas por `spentCents`, do maior para o menor, com uma ordenação estável, então os empates mantêm a ordem salva. A linha `Sem categoria` entra por último.
- `totalCents` é a soma dos `spentCents` das linhas.

O módulo reaproveita `cents`, `monthSpent`, `goalStatus` e `validGoals` de `src/goals.js`. Ele não cria regra nova, então o valor e a situação de uma categoria são calculados exatamente como em Metas (R5, R6). A conta é em centavos inteiros para que as linhas somem exatamente o total (R4). O módulo tem testes de unidade em `tests/summary.test.js`.

### View nova: `src/views/summary.js`

`renderSummary(root, store, ctx)` lê `store.expenses()`, `store.categories()` e `store.goals()`, chama `monthSummary` com `ctx.month` e mostra:

```
Resumo do mês                         ┌ Total do mês ┐
dezembro de 2026                      │  R$ 614,55   │
                                      └──────────────┘
● Alimentação   R$ 334,90   ● Dentro da meta
● Casa          R$ 186,75
● Lazer         R$ 64,00    ● Perto do limite
● Transporte    R$ 28,90    ● Acima da meta
```

- O cabeçalho segue o de Despesas: `page-head`, `h1` `Resumo do mês`, `monthLabel(month)` e um `total-card` com `data-testid` `summary-total`, o texto `Total do mês` e `formatMoney(totalCents / 100)`.
- A lista é um `ul` com `data-testid` `summary-list` e um `li` por linha. Cada `li` tem `data-testid` `summary-row`, `data-category` com o id da categoria (`data-uncategorized` na linha `Sem categoria`), a bolinha de cor, o nome, o valor em `summary-spent` e, quando `status` não é nulo, um `summary-status` com `data-status` e o texto da situação.
- Os nomes e as cores das categorias passam por `escapeHtml`.
- A tela não tem formulários nem botões. Ela nunca grava no store (R10).

### Texto da situação compartilhado

`STATUS_TEXT` (`ok` → `Dentro da meta`, `near` → `Perto do limite`, `over` → `Acima da meta`) sai de `src/views/goals.js` e passa a ser exportado por `src/goals.js`. As duas views o importam, então as duas telas não têm como divergir (R6). Metas continua mostrando o mesmo HTML.

### Rota

`src/app.js` acrescenta `{ path: 'resumo', label: 'Resumo', icon: '◔', render: (root, store, ctx) => renderSummary(root, store, ctx) }` ao fim de `ROUTES`. Despesas continua sendo `ROUTES[0]`, então continua sendo a rota padrão. `show()` já mostra a rota de novo a cada `hashchange`, com os dados atuais do store, o que garante o R9 sem cache.

### Testes

- `tests/summary.test.js` cobre `monthSummary`: as linhas e o total dos dados de exemplo (R2, R3, R4), as situações, inclusive com metas inválidas (R6), a linha de despesas sem categoria (R7), a ordem e os empates (R8) e um estado sem `goals` (R10).
- `tests/summary-view.test.js` monta o app com `memoryStorage` e `today = 2026-12-06`. Ele cobre a rota e o menu (R1). Ele compara os textos do DOM do Resumo com os de Despesas e Metas (R4, R5). Ele inclui e remove uma despesa pelo formulário e pelos botões de Despesas (R9). Ele usa um espião em `setItem` para conferir que mostrar a tela nunca grava (R10).

### Escolhas difíceis de desfazer

Nenhuma. O formato dos dados e a chave de armazenamento não mudam (R10), e a rota nova pode ser removida sem migrar nada. A única mudança pública é a entrada no menu e a URL `#/resumo`, que as pessoas podem salvar nos favoritos depois da release.

## Pontos de atenção

- **Totais que diferem em um centavo.** Despesas soma os valores brutos como números de ponto flutuante e formata o resultado, enquanto o resumo soma centavos inteiros por categoria. *Mitigação:* com valores em centavos inteiros, as duas contas dão o mesmo número. O teste da view compara os textos das duas telas, com os dados de exemplo e depois de uma inclusão e uma remoção (R4). Quem revisar deve conferir que o resumo nunca formata uma soma de ponto flutuante própria.
- **Valores com fração de centavo.** `store.addExpense` aceita qualquer número acima de zero, por exemplo `10.005`, embora o campo do formulário use `step=0.01`. Com esses valores, o arredondamento por categoria e o do mês inteiro podem diferir em R$ 0,01. *Mitigação:* é uma falha que já existe no store e está fora do escopo (D3). A spec a registra como limitação conhecida, e a sequência recomendada é um item de correção que arredonde os valores para centavos em `addExpense`.
- **Mexer na view de Metas.** Mover `STATUS_TEXT` muda `src/views/goals.js`. *Mitigação:* só a linha de import muda. `tests/goals-view.test.js` precisa passar sem edição, e quem revisar deve conferir que o diff de Metas é só o import.
- **Menu e rota padrão.** Uma entrada nova em `ROUTES` muda o menu. *Mitigação:* a entrada entra por último, então `ROUTES[0]` continua sendo Despesas. `tests/app.test.js` tira os rótulos esperados de `ROUTES`, então passa sem edição.
- **Categorias que não existem.** O store não tem `removeCategory`, então uma despesa sem categoria só vem de um valor de `localStorage` editado à mão ou de outra origem. *Mitigação:* o R7 cobre o caso com um teste que monta esse estado. A linha `Sem categoria` mantém o total igual ao de Despesas.
- **Mês perto da meia-noite.** `currentMonth` tira o mês de `toISOString()` (UTC), então, perto da meia-noite do último dia do mês, a data local e o mês mostrado podem ser diferentes. *Mitigação:* o resumo usa o mesmo `ctx.month` de todas as telas, então todas concordam. Mudar essa regra está fora do escopo.
- **Injeção pelos nomes.** Os nomes e as cores das categorias são digitados por quem usa o app. *Mitigação:* a view escapa os dois com `escapeHtml`. Quem revisar deve conferir cada interpolação em `src/views/summary.js`.
- **Um número errado na intenção.** A intenção dá o “Total do mês” de dezembro como R$ 614,15. As despesas de exemplo somam R$ 614,55 (R$ 427,80 com meta mais R$ 186,75 de Casa), e `tests/app.test.js` confere 614.55. *Mitigação:* esta spec usa R$ 614,55 (D4).
- **Sem capturas de tela.** O projeto não tem comando de captura, então as telas não são capturadas automaticamente. *Mitigação:* o esboço acima descreve a tela. O dono confere o app publicado contra os números de exemplo do R2 e do R4.
- **Privacidade.** Tudo fica no `localStorage` do navegador. O resumo só lê esses dados, e nada sai do aparelho.

## Perguntas em aberto

**D1. Em que ordem as linhas aparecem?**
**Recommended:** por valor gasto, do maior para o menor, com os empates na ordem salva e `Sem categoria` por último (R8). A tela responde “para onde foi o dinheiro”, e os maiores itens primeiro respondem isso num relance. Metas mantém a ordem dela.

**D2. Cada linha mostra a parte do mês que ela representa (por exemplo Casa 30%)?**
**Recommended:** não neste item. O resultado da intenção pede só os valores e a situação da meta. Uma coluna de porcentagem pode entrar depois sem mudar os dados.

**D3. O que acontece com valores que têm fração de centavo?**
**Recommended:** ficam fora do escopo aqui. O resumo trabalha em centavos inteiros por categoria, e a falha conhecida fica registrada em Pontos de atenção. Um item de correção separado deve fazer `store.addExpense` arredondar os valores para centavos, o que fecha a falha em todas as telas.

**D4. Qual total de dezembro está certo: R$ 614,15 (intenção) ou R$ 614,55?**
**Recommended:** R$ 614,55. É quanto as despesas de exemplo somam, o que Despesas mostra e o que `tests/app.test.js` confere. O número da intenção é um erro de digitação, e o dono deve confirmar.

**D5. Em que versão o resumo sai?**
**Recommended:** 0.3.0. É uma tela nova e acrescenta uma funcionalidade sem quebrar nada, como Metas na 0.2.0.

**D6. Que rótulo, ícone e posição a entrada do menu usa?**
**Recommended:** `Resumo` com o ícone `◔`, por último no menu, depois de Metas. O título da página é `Resumo do mês`. Acrescentar no fim mantém Despesas como rota padrão e a ordem atual do menu.
