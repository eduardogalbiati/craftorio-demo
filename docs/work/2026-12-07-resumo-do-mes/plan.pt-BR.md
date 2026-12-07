---
item: 2026-12-07-resumo-do-mes
stage: plan
status: accepted
date: 2026-12-07
approver: Eduardo Galbiati [Cazeh]
---

# Plano: Resumo do mês

Este plano constrói o spec assinado (R1–R14): uma tela Resumo do mês, a última entrada do menu lateral, que mostra o total do mês atual e, para cada categoria, o valor gasto, a porcentagem inteira e uma barra horizontal na cor da categoria, sem biblioteca de gráficos, lançada como 0.3.0. As escolhas D1–D7 do spec estão decididas. Premissa: o trabalho roda numa branch, com um único pull request para `main` (D1 abaixo).

## Arquivos que mudam

**Novos**

- `src/summary.js`: a aritmética pura do resumo, sem DOM. Exporta `monthSummary(expenses, categories, month)` → `{ total, rows }`, `sharePercent(spent, total)` e `shareLabel(spent, total)`, reaproveitando `cents` e `monthSpent` de `src/goals.js` e `monthOf` de `src/format.js`.
- `src/views/summary.js`: `renderSummary(root, store, ctx)`, a tela. Tem o cabeçalho `page-head` com `monthLabel(month)` e o cartão `summary-total`, a `summary-list` com uma `summary-row` por linha (bolinha, nome, valor, porcentagem e `share-bar` nas linhas não zeradas) e a mensagem `summary-empty`.
- `tests/summary.test.js`: testes unitários de `src/summary.js`.
- `tests/summary-view.test.js`: testes da tela por meio de `mountApp`.

**Alterados**

- `src/app.js`: importa `renderSummary` e acrescenta a quarta entrada de `ROUTES`, `{ path: 'resumo', label: 'Resumo do mês', icon: '◔' }`, depois de Metas. O comentário do topo lista `#/resumo`.
- `src/style.css`: só regras novas, `.summary-list` (linhas dispostas como em `.goal-list`, algarismos tabulares no valor e na porcentagem) e `.share-bar` (trilho de 8px em `var(--line)` com pontas arredondadas, `span` interno colorido inline).
- `README.md`: a seção "How it is built" cita `src/summary.js` e a tela Resumo do mês na linha de `src/views/`.
- `CHANGELOG.md`: uma entrada `0.3.0` (tela nova, sem mudança nos dados salvos).
- `package.json`: versão `0.3.0`. `dependencies` continua ausente.

**Não mudam** (R13): `src/views/expenses.js`, `src/views/categories.js`, `src/views/goals.js`, `src/goals.js`, `src/store.js`, `src/format.js`, todos os arquivos existentes em `tests/` e `.github/workflows/`.

## Ordem do trabalho

O passo 2 depende do passo 1, o passo 3 depende do passo 2, e o passo 4 fecha o item. Cada passo é uma issue.

1. **Aritmética do resumo** (R2, R3, R4, R5, R6, R7). Criar `src/summary.js`:
   - `total` filtra as despesas com `monthOf(date) === month` e soma `amount` com o mesmo `reduce` de Despesas.
   - Uma linha por categoria, com `spent = monthSpent(...)`, `percent = sharePercent(...)` e `share = cents(spent) * 100 / cents(total)` (0 quando o total é 0).
   - A linha `Sem categoria` (`id: null`, `color: '#64748b'`) soma as despesas do mês cujo `categoryId` não corresponde a nenhuma categoria, e só entra quando essa soma não é zero.
   - Ordenar por `cents(spent)` decrescente e depois pelo nome, com `localeCompare(…, 'pt-BR', { sensitivity: 'base' })`.
   - `sharePercent` é `Math.round` sobre centavos, `0` quando o total é zero. `shareLabel` devolve `'0%'`, `'< 1%'` ou `'<n>%'`.

   Adicionar `tests/summary.test.js`.
2. **Rota e tela** (R1, R2, R3, R4, R6, R8, R9, R10). Acrescentar a rota em `src/app.js` e criar `src/views/summary.js` com o markup e os ganchos de teste do spec:
   - o cabeçalho e o cartão `summary-total`, montados como o `month-total` de Despesas;
   - a `ol.card.summary-list[aria-label="Gastos por categoria"]` com as linhas (`data-category=""` para `Sem categoria`), e um `div.share-bar[aria-hidden="true"] > span` com `width` e `background` inline só nas linhas não zeradas;
   - `p.empty[data-testid="summary-empty"]` `Nenhuma despesa neste mês.` no lugar da lista quando o total é zero.

   Todo valor vindo dos dados passa por `escapeHtml`, e a cor da barra passa também pela verificação de D3. Acrescentar as regras em `src/style.css` e escrever os primeiros testes em `tests/summary-view.test.js` (R1–R10).
3. **Atualização e estados salvos** (R11, R12, R13). Completar `tests/summary-view.test.js`:
   - adicionar e remover uma despesa pelo store, chamar o `show()` que `mountApp` devolve e conferir o novo total, as linhas, a ordem e as barras;
   - montar sobre um estado no formato da 0.1.0 (sem `goals`) e sobre um no formato da 0.2.0, e conferir que cada um mostra os próprios dados;
   - envolver `storage.setItem` num spy e conferir que a renderização do resumo nunca o chama.

   Rodar a suíte inteira e conferir que os arquivos de teste existentes ficaram intocados.
4. **Documentos e release** (R14, R13).
   - Atualizar o `README.md`, acrescentar a entrada no `CHANGELOG.md` e subir o `package.json` para `0.3.0`.
   - Abrir o pull request para `main` e conferir que o CI está verde (`npm test`, `npm run build`) e que os arquivos listados como não alterados não têm diff. Anexar uma captura de `#/resumo` feita à mão.
   - Depois do merge, publicar a tag `v0.3.0` em `main`. O workflow Deploy a publica no GitHub Pages.

**D1. Quatro issues, um pull request?**
**Recomendado:** sim. As quatro issues são trabalhadas em ordem numa branch, e um único pull request para `main` fecha todas, como o R14 pede.

**D2. Este item corrige o "R$ 614,05" do intent (D7 do spec)?**
**Recomendado:** não. Os runs de Code & Build nunca escrevem em `docs/work/`, então o valor é corrigido em `intent.md` / `intent.pt-BR.md` na próxima vez que o intent for editado, como diz o D7 do spec. Nenhum passo deste plano faz isso.

## Riscos

- **Totais que divergem de Despesas ou das linhas.** O total soma reais em ponto flutuante, enquanto as linhas são comparadas em centavos.
  *Mitigação:* o total usa exatamente o filtro e o `reduce` de Despesas, e as linhas usam o `monthSpent` de Metas. Um teste de tela compara o texto do total com `[data-testid="month-total"] strong` em Despesas, e um teste unitário confere que as linhas somam o total em centavos inteiros, com os dados de exemplo e num caso com uma despesa `Sem categoria`.
- **Porcentagens que somam 99% ou 101%.** O arredondamento para inteiro dá 54 + 30 + 10 + 5 = 99% com os dados de exemplo.
  *Mitigação:* a tela não mostra soma de porcentagens, e os casos do R4 fixam o arredondamento (D1 do spec).
- **Markup ou CSS injetado pelo `localStorage`.** Nomes e cores podem ser adulterados. O `escapeHtml` impede sair do atributo, mas uma cor como `red;background-image:url(https://…)` ainda entraria no `style` inline da barra e faria o navegador buscar uma URL.
  *Mitigação:* `escapeHtml` em todo valor e a verificação de cor do D3 no `background` da barra. Testes unitários usam um nome com `<script>` e uma cor com `url(`.
- **A cor de `Sem categoria` é também a cor padrão de uma categoria nova** (`#64748b` em `src/store.js` e `src/views/categories.js`), então duas linhas podem ter a mesma cor.
  *Mitigação:* a cor nunca é o único sinal. Cada linha mostra nome, valor e porcentagem em texto, e as barras são `aria-hidden` (R9).
- **Um contrato que outro código lê: o caminho `resumo`.** Depois do release, `#/resumo` pode ir para os favoritos.
  *Mitigação:* o caminho foi decidido pelo spec (D6) e é fixado pelo teste do R1. Renomear depois exige um redirecionamento.
- **Regressões em Despesas, Categorias e Metas (R13).**
  *Mitigação:* a aritmética é um módulo novo (o total de Despesas não é refatorado para ele), o CSS só ganha classes novas, nenhum arquivo de teste existente é editado, e a revisão do PR confere o diff vazio nos arquivos listados como não alterados.
- **Listeners de `hashchange` acumulando nos testes.** `mountApp` adiciona um listener global a cada montagem.
  *Mitigação:* os testes de tela re-renderizam com o `show()` devolvido e mudam `location.hash` num `location` falso, como os testes de Metas.
- **Larguras das barras no jsdom.** A porcentagem exata (por exemplo 54,4952…%) volta como string em `style.width`.
  *Mitigação:* os testes comparam `parseFloat(style.width)` com `toBeCloseTo` e conferem a ordem das larguras.
- **Dados de exemplo só em dezembro de 2026, e virada do mês em UTC.** O spec aceita os dois.
  *Mitigação:* os testes fixam `today = new Date('2026-12-07T12:00:00Z')` (e janeiro de 2027 para o R10), e o resumo usa o mesmo `ctx.month` de Despesas e Metas.
- **Não há comando de screenshot.** O projeto não tem ferramenta de captura.
  *Mitigação:* o pull request leva uma captura de `#/resumo` com os dados de exemplo, feita à mão a partir do `npm run dev` (ver Prova).

**D3. A cor da barra é verificada antes de entrar no style inline?**
**Recomendado:** sim. O `background` da barra e a bolinha usam a cor da categoria só quando ela casa com `/^#[0-9a-f]{3}([0-9a-f]{3})?$/i` (o formato do `input type="color"` e dos dados de exemplo), e `#64748b` caso contrário. Isso fecha o caminho do `url(` no CSS que o `escapeHtml` deixa aberto. É um pequeno acréscimo ao "escapeHtml em todo valor" do spec, para o dono confirmar no Accept plan.

## Prova

O `npm test` roda todas as verificações abaixo. O CI o roda no pull request, e o workflow Deploy roda de novo na tag.

- **R1:** `summary-view.test.js` abre `#/resumo` e confere que o `h1` é `Resumo do mês`, que `[data-route="resumo"]` é o último link do menu e tem a classe `active`, e que um hash vazio ainda abre Despesas. O teste "lists every route in the side menu" de `app.test.js` passa sem mudanças.
- **R2:** em `summary.test.js`, `monthSummary(seed, …, '2026-12').total` é 614.55 e uma despesa de novembro não entra. Na tela, `[data-testid="summary-total"] strong` mostra `R$ 614,55`, igual ao texto de `[data-testid="month-total"] strong` em `#/despesas` com o mesmo `today`, e o cabeçalho mostra `dezembro de 2026`.
- **R3:** as linhas dão R$ 334,90, R$ 186,75, R$ 64,00 e R$ 28,90 (no teste unitário e nos textos de `summary-amount`), e a soma de `cents(spent)` das linhas é igual a `cents(total)`, também num caso com uma despesa `Sem categoria`.
- **R4:** `sharePercent` com (334.90, 614.55) → 54, (28.90, 614.55) → 5 e (0, 614.55) → 0, `shareLabel(0.01, 1000)` → `< 1%`, e total zero → 0. A tela mostra 54%, 30%, 10%, 5% em `summary-percent`.
- **R5:** a ordem das linhas é Alimentação, Casa, Lazer, Transporte. Um caso unitário com duas categorias de mesmo valor as ordena pelo nome (`Água` antes de `Banco`, ignorando o acento).
- **R6:** uma categoria nova sem despesas aparece depois das outras, com `R$ 0,00` e `0%` e sem `.share-bar`. Duas categorias assim ficam em ordem de nome.
- **R7:** uma despesa do mês com `categoryId` desconhecido gera uma linha `Sem categoria` com `id: null`, cor `#64748b` e porcentagem própria, ordenada pelo valor. Sem essas despesas, a linha não aparece. Na tela, a `summary-row` dela tem `data-category=""`.
- **R8:** a barra de Alimentação tem cerca de 54,5% de largura e é a mais larga, as larguras diminuem na ordem das linhas, cada `span` tem a cor da sua categoria como `background`, e o `package.json` não tem a chave `dependencies`.
- **R9:** toda `.share-bar` tem `aria-hidden="true"`, a lista tem `aria-label="Gastos por categoria"`, e o texto de cada linha contém nome, valor e porcentagem.
- **R10:** com `today` em janeiro de 2027, o total mostra `R$ 0,00`, `summary-empty` mostra `Nenhuma despesa neste mês.` e não há nenhuma `summary-row` nem `.share-bar`. O mesmo vale sem categorias e sem despesas.
- **R11:** depois de `store.addExpense` (Lazer, R$ 10,00 em 2026-12-07) e `show()`, o total é `R$ 624,55` e Lazer mostra `R$ 74,00`. Depois de removê-la e chamar `show()` de novo, o resumo volta aos valores de exemplo.
- **R12:** um JSON no formato da 0.1.0 e um no formato da 0.2.0 no storage mostram cada um as próprias linhas, e um spy em `storage.setItem` não registra nenhuma chamada durante a renderização do resumo.
- **R13:** o diff do PR em `src/views/expenses.js`, `src/views/categories.js`, `src/views/goals.js` e nos arquivos de teste existentes é vazio, `src/style.css` só tem linhas acrescentadas, e `app.test.js` passa sem mudanças.
- **R14:** o CI está verde no pull request (`npm test`, `npm run build`), o `README.md` cita a tela e `src/summary.js`, o `CHANGELOG.md` tem a entrada `0.3.0`, o `package.json` está em `0.3.0`, a tag `v0.3.0` está em `main` e o run do Deploy a publica. A descrição do PR tem uma captura de `#/resumo` feita à mão em dezembro de 2026, mostrando as quatro linhas e as barras.

## Progresso

| Passo | Status | Run | Commit / PR | Issue |
|---|---|---|---|---|
| 1. Aritmética do resumo | não iniciado |  |  |  |
| 2. Rota e tela | não iniciado |  |  |  |
| 3. Atualização e estados salvos | não iniciado |  |  |  |
| 4. Documentos e release | não iniciado |  |  |  |
