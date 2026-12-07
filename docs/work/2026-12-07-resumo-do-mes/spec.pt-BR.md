---
item: 2026-12-07-resumo-do-mes
stage: spec
status: signed off
date: 2026-12-07
source: spec.md
approver: Eduardo Galbiati [Cazeh]
---

# Spec: Resumo do mês

## Requisitos

Valem as escolhas D1 a D8 do intent: só o mês atual; categorias sem gasto aparecem na lista com R$ 0,00, mas ficam fora do gráfico; participação em número inteiro por categoria; ordem por valor e depois por nome; sem metas; sem biblioteca de gráficos; item de menu por último; sem clique para Despesas. O texto da interface é em português. Os números abaixo usam os dados de exemplo em 07/12/2026, cujo total de dezembro é R$ 614,55 (ver D7).

**R1. O menu lateral tem um item Resumo do mês, por último, que abre uma tela própria.** `ROUTES` ganha uma quarta entrada depois de Metas, com caminho `resumo` e rótulo `Resumo do mês`. Abrir `#/resumo` mostra uma tela cujo `h1` é `Resumo do mês`, e `[data-route="resumo"]` recebe a classe `active`. O hash vazio continua abrindo Despesas (`ROUTES[0]`). O teste existente "lists every route in the side menu" passa sem edição.

**R2. A tela mostra o mês atual e o total dele, igual ao "Total do mês" de Despesas.** O cabeçalho mostra `monthLabel(ctx.month)` ("dezembro de 2026") e um cartão `Total do mês`. O valor do cartão é a soma do `amount` de todas as despesas com `monthOf(date) === ctx.month`, formatada com `formatMoney`. Para qualquer estado salvo, o texto do total é igual ao texto de `[data-testid="month-total"] strong` em Despesas para o mesmo `today`. Com os dados de exemplo, dá R$ 614,55.

**R3. Cada categoria mostra quanto foi gasto nela no mês atual, e os valores somam o total.** O valor de uma categoria é `monthSpent(expenses, category.id, month)`, o mesmo que Metas mostra, formatado com `formatMoney`. Com os dados de exemplo: Alimentação R$ 334,90, Casa R$ 186,75, Lazer R$ 64,00, Transporte R$ 28,90. Os valores de todas as linhas (inclusive a linha do R7), somados em centavos inteiros, são iguais ao total do R2 em centavos inteiros.

**R4. Cada categoria mostra sua participação no total do mês como percentual inteiro.** A participação é `Math.round(cents(spent) × 100 / cents(total))` seguida de `%`. Uma participação diferente de zero que arredonda para 0 mostra `< 1%`, e uma categoria sem gasto mostra `0%`. Com os dados de exemplo: 54%, 30%, 10%, 5%. As participações não são forçadas a somar 100%. Casos unitários: (33490, 61455) → 54, (2890, 61455) → 5, (1, 100000) → `< 1%`, (0, 61455) → 0.

**R5. As categorias aparecem pelo valor gasto, do maior para o menor, e pelo nome quando os valores empatam.** Os valores são comparados em centavos inteiros. Os empates são ordenados pelo nome com `localeCompare(…, 'pt-BR', { sensitivity: 'base' })`, como em Categorias. Com os dados de exemplo, a ordem é Alimentação, Casa, Lazer, Transporte.

**R6. As categorias sem gasto no mês aparecem depois das outras, sem barra.** Cada uma mostra o nome, o ponto de cor, `R$ 0,00` e `0%`, ordenadas entre si pelo nome (R5). Elas não têm barra no gráfico (R8).

**R7. As despesas cuja categoria não existe mais entram numa linha `Sem categoria`.** As despesas do mês atual cujo `categoryId` não corresponde a nenhuma categoria são somadas numa linha chamada `Sem categoria`, na cor `#64748b` (a que Despesas usa para elas), com participação e barra próprias. Ela é ordenada pelo valor, como as outras linhas, e só aparece quando o valor não é zero. Assim o R3 vale mesmo para esses dados.

**R8. Um gráfico de barras mostra como o total se divide entre as categorias, cada uma na sua cor.** Cada linha com valor diferente de zero tem uma barra horizontal. A parte preenchida ocupa `cents(spent) × 100 / cents(total)` por cento da trilha (a participação exata, não a arredondada), na `color` da categoria. Com os dados de exemplo, a barra de Alimentação é a mais larga (cerca de 54,5%), depois Casa, Lazer e Transporte. Nenhuma biblioteca de gráficos é adicionada: `package.json` continua sem `dependencies`.

**R9. Todo número pode ser lido como texto, sem o gráfico e sem as cores.** Cada linha mostra nome, valor e percentual como texto visível. As barras têm `aria-hidden="true"`, então um leitor de tela lê a lista (`aria-label="Gastos por categoria"`) linha por linha, com a mesma informação. Nenhum número é dado só pela cor.

**R10. Um mês sem despesas mostra uma mensagem de vazio no lugar da lista e do gráfico.** Quando o mês atual não tem despesas, o total mostra R$ 0,00, a tela mostra `Nenhuma despesa neste mês.` (`[data-testid="summary-empty"]`) e nenhuma linha ou barra aparece. O mesmo vale quando não há categorias nem despesas.

**R11. O resumo mostra as despesas atuais toda vez que é aberto.** Depois de adicionar ou remover uma despesa em Despesas, abrir `#/resumo` mostra o novo total, os novos valores, participações, ordem e barras, sem recarregar a página.

**R12. Estados salvos pela 0.1.0 e pela 0.2.0 abrem o resumo sem erro, e o resumo não grava nada.** Um estado sem o campo `goals` (0.1.0) e um estado com metas (0.2.0) mostram o resumo com as próprias categorias e despesas. Mostrar o resumo nunca chama `storage.setItem`: o formato e os dados salvos não mudam.

**R13. Despesas, Categorias e Metas não mudam.** `src/views/expenses.js`, `src/views/categories.js`, `src/views/goals.js` e os testes existentes ficam com diff vazio. As regras de CSS existentes não são editadas (só acréscimos), e a rota padrão continua sendo Despesas.

**R14. A mudança entra pelo fluxo do repositório.** Um pull request para `main`, com `npm test` e `npm run build` passando no CI. Testes novos cobrem R1–R12. O `README.md` lista a tela Resumo do mês, o `CHANGELOG.md` tem uma entrada `0.3.0`, o `package.json` está em `0.3.0` e o release é a tag `v0.3.0` na `main` (D5).

## Design

### Cálculo do resumo (`src/summary.js`, novo, puro)

O módulo não usa DOM, então os testes unitários cobrem R2–R7 diretamente. Contrato:

| Export | Contrato |
|---|---|
| `monthSummary(expenses, categories, month)` | devolve `{ total, rows }`. `total` é a soma do `amount` das despesas com `monthOf(date) === month`, com o mesmo filtro e o mesmo `reduce` de Despesas (R2). `rows` tem uma entrada por categoria, `{ id, name, color, spent, percent, share }`, com `spent = monthSpent(expenses, id, month)` de `src/goals.js` (R3). Tem também a entrada `Sem categoria` (`id: null`, `color: '#64748b'`) quando as despesas do mês com `categoryId` desconhecido somam mais que zero (R7). As linhas são ordenadas por `cents(spent)` decrescente e depois pelo nome em pt-BR (R5, R6) |
| `sharePercent(spent, total)` | `Math.round(cents(spent) * 100 / cents(total))`; `0` quando o total é zero (R4) |
| `shareLabel(spent, total)` | o texto: `'0%'` sem gasto, `'< 1%'` quando o percentual é 0 mas o gasto não é, e `'<n>%'` nos demais casos (R4) |

`share` é a razão exata `cents(spent) * 100 / cents(total)`, usada na largura da barra (R8). O módulo reaproveita `cents` e `monthSpent` de `src/goals.js` e `monthOf` de `src/format.js`, então os números saem das mesmas regras de Despesas e Metas. O total de Despesas não é movido para este módulo, porque Despesas não pode mudar (R13). Em vez disso, um teste compara as duas telas.

### Tela (`src/views/summary.js`, nova) e rota (`src/app.js`)

`ROUTES` ganha `{ path: 'resumo', label: 'Resumo do mês', icon: '◔', render: (root, store, ctx) => renderSummary(root, store, ctx) }` como última entrada (R1, D6). O roteador já passa `{ month: currentMonth(today) }` e redesenha a tela a cada `hashchange`. `renderSummary` lê `store.categories()` e `store.expenses()` a cada vez que desenha e não guarda cache, o que garante o R11. Ele não chama nenhum método do store que grave (R12). O comentário no topo de `app.js` que lista as rotas ganha `#/resumo`.

Mockup (dados de exemplo, 07/12/2026):

    ┌────────────────┬──────────────────────────────────────────────────────┐
    │ ▣ Despesas     │  Resumo do mês                     ┌──────────────┐  │
    │                │  dezembro de 2026                  │ Total do mês │  │
    │ ◧ Despesas     │                                    │  R$ 614,55   │  │
    │ ◈ Categorias   │                                    └──────────────┘  │
    │ ◎ Metas        │  ┌────────────────────────────────────────────────┐  │
    │ ◔ Resumo do mês│  │ ● Alimentação              R$ 334,90     54%   │  │
    │                │  │ [█████████████████████░░░░░░░░░░░░░░░░░░]      │  │
    │                │  │ ● Casa                     R$ 186,75     30%   │  │
    │                │  │ [████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░]      │  │
    │                │  │ ● Lazer                     R$ 64,00     10%   │  │
    │                │  │ [████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]      │  │
    │                │  │ ● Transporte                R$ 28,90      5%   │  │
    │                │  │ [██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]      │  │
    │                │  └────────────────────────────────────────────────┘  │
    └────────────────┴──────────────────────────────────────────────────────┘

    Cada barra é preenchida na cor da categoria; uma categoria com R$ 0,00 não tem barra.
    Um mês sem despesas mostra só:  Nenhuma despesa neste mês.

Marcação e ganchos de teste:

- `header.page-head` com `h1` `Resumo do mês`, `p.muted` com `monthLabel(month)` e `div.total-card[data-testid="summary-total"]` com `span.muted` `Total do mês` e `strong` (R2), na mesma estrutura de Despesas.
- `ol.card.summary-list[data-testid="summary-list"][aria-label="Gastos por categoria"]` com um `li[data-testid="summary-row"][data-category="<id>"]` por linha (`data-category=""` para `Sem categoria`). Cada linha tem `span.dot` na cor da categoria, o nome, `[data-testid="summary-amount"]`, `[data-testid="summary-percent"]` e, só nas linhas diferentes de zero, `div.share-bar[aria-hidden="true"] > span` com `width:<share>%` e `background:<color>` inline (R3–R9).
- `p.empty[data-testid="summary-empty"]` `Nenhuma despesa neste mês.` quando o total é zero, no lugar da lista (R10).
- Todo texto e toda cor que vêm dos dados passam por `escapeHtml`, como em Metas.

Estilos (`src/style.css`, só acréscimos): as linhas de `.summary-list` seguem o layout de `.goal-list` (o nome ocupa o espaço livre; valor e percentual alinhados à direita, com algarismos tabulares como em `.num`). `.share-bar` é uma trilha de 8px com fundo `var(--line)` e pontas arredondadas, e o `span` interno recebe a cor inline.

### Escolhas difíceis de reverter

- **O caminho da rota `resumo`.** Depois do release, as pessoas podem salvar `#/resumo` nos favoritos, e renomear depois exigiria um redirecionamento. O nome é curto e em português, como `despesas`, `categorias` e `metas`.
- **Sem biblioteca de gráficos (D6 do intent).** As barras são HTML/CSS, então o app continua sem dependências de runtime. Um gráfico mais rico no futuro seria uma decisão nova, não uma amarra desta.
- Nada é acrescentado aos dados salvos, então não há migração a desfazer.

### Testes

- `tests/summary.test.js`: `monthSummary` com o seed (total, valores, ordem, participações), empate pelo nome, categorias zeradas por último, a linha `Sem categoria` e a ausência dela, outros meses fora da conta, mês vazio, e `sharePercent` / `shareLabel` com os casos do R4 (R2–R7).
- `tests/summary-view.test.js`, via `mountApp` com `today = new Date('2026-12-07T12:00:00Z')`:
  - o item de menu é o último e fica ativo em `#/resumo`, e o hash vazio continua abrindo Despesas (R1);
  - o texto do total é igual ao total de Despesas (R2);
  - as quatro linhas, com textos e ordem (R3–R5);
  - uma categoria nova sem despesas aparece por último, sem barra (R6);
  - largura e cor das barras, e `aria-hidden` em todas elas (R8, R9);
  - `today` em janeiro de 2027 mostra a mensagem de vazio e nenhuma linha (R10);
  - uma despesa adicionada e removida pelo store aparece no `show()` seguinte (R11);
  - um JSON no formato da 0.1.0 é exibido, e um spy no storage mostra que o resumo nunca chama `setItem` (R12).
- Os arquivos de teste existentes não são editados (R13).

### Documentos e release

O `README.md` lista a tela e `src/summary.js`, o `CHANGELOG.md` ganha `0.3.0`, o `package.json` vai para `0.3.0`, há um PR para `main`, e o release é a tag `v0.3.0` (R14).

## Pontos de atenção

- **Participações que não somam 100%.** O arredondamento para inteiro dá 54 + 30 + 10 + 5 = 99% com os dados de exemplo. *Mitigação:* a tela não mostra soma de percentuais, os valores em reais somam exatamente (R3), e os testes unitários fixam a regra de arredondamento (D1).
- **Totais que divergem em um centavo.** Despesas soma reais em ponto flutuante, e o `formatMoney` arredonda o resultado. Se algum valor salvo tiver fração de centavo, os valores arredondados das categorias podem diferir do total em R$ 0,01. Isso só acontece com dados editados à mão, porque o formulário aceita apenas passos de 0,01. *Mitigação:* o total usa exatamente a conta de Despesas (concordar com Despesas é a restrição), as categorias usam o `monthSpent` de Metas, e a conferência em centavos do R3 é testada com dados que o app consegue criar.
- **Despesas de categoria desconhecida.** Hoje o store não consegue criá-las (não há exclusão de categoria, e `addExpense` confere a categoria), mas dados editados à mão ou futuros podem ter. Sem cuidado, as linhas não somariam o total. *Mitigação:* a linha `Sem categoria` (R7, D3).
- **Virada do mês em UTC.** `currentMonth` usa `toISOString()`, então depois das 21h do último dia do mês, no horário de Brasília, o app já mostra o mês seguinte. *Mitigação:* o resumo usa o mesmo `ctx.month` de Despesas e Metas, então as telas sempre concordam. Mudar a regra está fora do escopo.
- **Dados de exemplo só em dezembro de 2026.** A partir de janeiro de 2027, um visitante novo da demo vê o resumo vazio, e no começo de cada mês há pouco nele (D1 do intent). *Mitigação:* o estado vazio é claro (R10), e os testes fixam `today`. Atualizar o seed é outro item.
- **Cores escolhidas pela pessoa.** Duas categorias podem ter cores parecidas, ou cores de baixo contraste com a trilha. *Mitigação:* a cor nunca é o único sinal: cada barra fica na linha da sua categoria, com o nome, o valor e o percentual em texto, e as barras têm `aria-hidden` (R9).
- **Marcação injetada.** Nomes e cores vêm do `localStorage` e podem ser adulterados. *Mitigação:* `escapeHtml` em todo valor vindo dos dados, inclusive no `background` inline.
- **Regressões nas outras telas (R13).** *Mitigação:* os arquivos de teste existentes não são editados, e o CSS só recebe acréscimos. O revisor deve conferir que o diff em `expenses.js`, `categories.js`, `goals.js` e nos testes existentes está vazio.
- **Dado do intent.** O intent dá o total de dezembro como R$ 614,05, mas as despesas de exemplo somam R$ 614,55, valor que `tests/app.test.js` confere. Este spec usa R$ 614,55 (D7).
- **Capturas de tela.** O projeto não tem comando de captura. *Mitigação:* anexar as telas à mão. O mockup acima descreve a tela nova.
- **Privacidade.** O resumo só lê dados que já estão no navegador. Nada novo é gravado ou enviado.

## Perguntas em aberto

**D1. Como a participação é arredondada para inteiro?**
**Escolhido:** para o inteiro mais próximo (`Math.round` sobre centavos), com `< 1%` para uma participação diferente de zero que arredonda para 0. É a leitura mais fiel de uma participação (os 4,70% de Transporte aparecem como 5%, não 4%) e ainda dá o exemplo do intent, "Alimentação 54%". Arredondar para baixo, como o `goalPercent`, serve a um limite de meta, não a uma participação.

**D2. Que tipo de gráfico?**
**Escolhido:** uma barra horizontal por linha de categoria, com largura igual à participação no total, na cor da categoria. Barras com a mesma base são mais fáceis de comparar do que os segmentos de uma barra empilhada ou as fatias de uma rosca, ficam ao lado do texto que ilustram e precisam só de HTML/CSS (D6 do intent).

**D3. O que acontece com as despesas do mês cuja categoria não existe?**
**Escolhido:** somá-las numa linha cinza `Sem categoria`, mostrada só quando o valor não é zero. Despesas já as conta no total, então deixá-las de fora quebraria a promessa de que as categorias somam o total.

**D4. Num mês sem despesas, as categorias aparecem com R$ 0,00?**
**Escolhido:** não. Só a mensagem de vazio aparece (R10). Uma lista de zeros não acrescenta nada, e o intent pede uma mensagem de vazio clara.

**D5. Qual versão este release leva?**
**Escolhido:** `0.3.0` (tag `v0.3.0`). É uma tela nova, sem mudança nos dados salvos, então é um aumento menor sobre a 0.2.0.

**D6. Que caminho e que ícone o item de menu usa?**
**Escolhido:** caminho `resumo` e ícone `◔`. O caminho é curto e em português, como os outros. O ícone é um caractere geométrico da mesma família de `◧`, `◈` e `◎` que sugere uma fatia, sem asset novo.

**D7. O "R$ 614,05" do intent deve ser corrigido?**
**Escolhido:** sim. R$ 614,55 é a soma das despesas de exemplo e o valor que o teste existente confere. Corrigir o número em `intent.md` / `intent.pt-BR.md` na próxima edição do intent, como o spec de Metas já tinha apontado. Nenhum requisito muda.
