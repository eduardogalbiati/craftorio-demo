---
item: 2026-12-06-metas-por-categoria
stage: spec
status: draft
date: 2026-12-06
translation: spec.md
---

# Spec: Metas por categoria

## Requirements

A nota do dono resolve as questões em aberto do intent: D1 a D8 seguem as respostas **Recommended:** (amarelo a partir de 80%, gastar exatamente a meta é amarelo, categorias sem meta são listadas, metas definidas na própria tela Metas, um valor fixo por categoria para todos os meses, só o mês atual, valor > 0 com centavos e removível, metas de exemplo no seed). Os requisitos abaixo aplicam essas respostas. Os textos da interface são em português.

**R1. O menu lateral tem a entrada Metas, que abre a tela Metas.** `ROUTES` tem uma terceira entrada depois de Despesas e Categorias, com path `metas` e rótulo `Metas`. Abrir `#/metas` mostra uma tela cujo `h1` é `Metas`, e o link `[data-route="metas"]` recebe a classe `active`. O teste existente "lists every route" passa sem alterações.

**R2. A pessoa define uma meta mensal para uma categoria que não tem meta.** Em Metas, digitar `800` (ou `800.5`) no campo de meta de uma categoria e confirmar grava esse valor como a meta da categoria. A categoria passa a aparecer como linha de meta. Valor vazio, zero ou negativo é recusado: a mensagem `Informe um valor de meta maior que zero.` aparece na linha (`role="alert"`) e nada é gravado. O store recusa uma categoria desconhecida com erro.

**R3. A pessoa altera uma meta.** Numa linha de meta, `Alterar` abre o mesmo campo já preenchido com a meta atual. Salvar um novo valor válido substitui a meta. Vale a mesma validação de R2.

**R4. A pessoa remove uma meta.** Numa linha de meta, `Remover` apaga a meta na hora. A categoria passa para as categorias sem meta, e nenhuma despesa dela muda (a contagem de despesas e o total de Despesas continuam iguais).

**R5. Cada linha de meta mostra a meta e quanto foi gasto no mês atual.** O gasto é a soma do `amount` das despesas com aquele `categoryId` cujo `monthOf(date)` é igual ao mês que o roteador passa (`ctx.month`, o mesmo mês de Despesas). Os dois valores são formatados com `formatMoney`, como `R$ 334,90 de R$ 800,00`. Despesas de outros meses não entram na soma. Com o seed em 06/12/2026, Alimentação mostra R$ 334,90, sem somar meses anteriores.

**R6. Cada linha de meta tem uma barra de progresso de gasto ÷ meta, com três estados.** O estado é `ok` quando o gasto é < 80% da meta, `near` quando 80% ≤ gasto ≤ 100% da meta, e `over` quando o gasto passa da meta. Os valores são comparados em centavos inteiros. A barra é desenhada na cor normal (accent) para `ok`, em amarelo para `near` e em vermelho para `over`. Ela expõe `data-status` e `role="progressbar"` com `aria-valuenow` igual ao percentual. O preenchimento fica limitado a 100% de largura. A linha também mostra o percentual em texto (arredondado para baixo, por exemplo `91%`, `115%`) e, quando `over`, o texto `Acima da meta`. Assim a cor nunca é o único sinal. Casos de teste unitário: (0, 800) → ok, (639,99, 800) → ok, (640, 800) → near, (800, 800) → near, (800,01, 800) → over.

**R7. As categorias sem meta aparecem depois das linhas de meta.** Elas ficam numa seção `Sem meta`, na ordem do store, cada uma com nome, bolinha de cor, gasto do mês atual e um campo com o botão `Definir meta`, que define a meta (R2). Quando nenhuma categoria tem meta, a área de metas mostra `Nenhuma meta definida.`.

**R8. Metas reflete as despesas atuais sempre que é aberta.** Depois de adicionar ou remover uma despesa em Despesas, abrir Metas mostra o novo gasto, percentual e estado daquela categoria, sem recarregar a página.

**R9. As metas continuam lá depois de recarregar a página.** As metas são gravadas na mesma entrada do `localStorage` que o resto dos dados (`craftorio-demo:v1`). Um novo store criado sobre o mesmo storage devolve as mesmas metas.

**R10. Um estado salvo sem metas continua funcionando.** Um estado salvo pela versão 0.1.0 (categorias e despesas, sem o campo `goals`) carrega sem erros. Categorias e despesas ficam intactas, nada é mesclado com o seed, e Metas lista todas as categorias em `Sem meta`. Definir a primeira meta acrescenta o campo a esse estado salvo e mantém todo o resto.

**R11. O seed traz três metas de exemplo que mostram os três estados.** Um navegador sem dados salvos começa com Alimentação R$ 800,00, Lazer R$ 70,00 e Transporte R$ 25,00. Em 06/12/2026, Metas mostra Alimentação R$ 334,90 (41%, ok), Lazer R$ 64,00 (91%, near) e Transporte R$ 28,90 (115%, over), com Casa em `Sem meta` (R$ 186,75 gastos). `reset()` traz essas metas de volta.

**R12. Despesas e Categorias não mudam.** Marcação, comportamento e textos continuam como estão. `tests/app.test.js` e `tests/store.test.js` passam sem ser editados (os testes novos ficam em blocos `it` novos ou em arquivos novos).

**R13. A mudança chega pelo fluxo do repositório.** Um pull request para `main` com `npm test` e `npm run build` passando no CI. Testes novos cobrem R2 a R11. O `README.md` lista a tela Metas, o `CHANGELOG.md` tem a entrada 0.2.0, o `package.json` fica em `0.2.0`, e a release é a tag `v0.2.0` em `main`.

## Design

### Dados (store, `src/store.js`)

O estado ganha um campo opcional `goals`: um objeto que liga o id da categoria ao valor da meta em reais (número > 0), por exemplo `{ food: 800, leisure: 70, transport: 25 }`.

- **Decisão difícil de reverter: um mapa por id de categoria, dentro da entrada `craftorio-demo:v1` que já existe, sem chave nova nem troca de versão.** O formato de mapa só permite uma meta por categoria (intent D5: um valor fixo, sem mês). Manter a chave faz os dados da 0.1.0 serem lidos como estão (R10). Acrescentar o campo é compatível com os dados antigos, então não é preciso chave `v2` nem passo de migração. Depois da release, os navegadores guardam esse formato, e itens futuros (metas por mês, por exemplo) vão ter que lê-lo.
- `load()` continua igual (sem mesclar com o seed). Toda leitura usa `state.goals ?? {}`, então um campo ausente significa "sem metas".
- `SEED.goals = { food: 800, leisure: 70, transport: 25 }` (R11). `reset()` já clona o `SEED`.

Métodos novos do store (os existentes não mudam):

| Método | Contrato |
|---|---|
| `goals()` | devolve o mapa de metas (`{}` quando ausente) |
| `goal(categoryId)` | o valor da meta, ou `null` |
| `setGoal(categoryId, amount)` | `Number(amount)` precisa ser `> 0` e a categoria precisa existir; senão lança `Error('Informe um valor de meta maior que zero.')` ou `Error('Categoria desconhecida.')`. Grava o valor (cria `state.goals` se faltar), chama `save()` e devolve o valor |
| `removeGoal(categoryId)` | apaga a chave, se existir, e chama `save()`. Nunca mexe nas despesas |

### Cálculo das metas (`src/goals.js`, novo, funções puras)

- `monthSpent(expenses, categoryId, month)` → soma do `amount` das despesas daquela categoria com `monthOf(date) === month`, reaproveitando o `monthOf` de `src/format.js` (R5).
- `goalStatus(spent, goal)` → `'ok' | 'near' | 'over'`, com os dois valores convertidos em centavos (`Math.round(x * 100)`): `over` se gasto > meta, `near` se gasto × 100 ≥ meta × 80, senão `ok` (R6, intent D1/D2).
- `goalPercent(spent, goal)` → `Math.floor(spent / goal * 100)`. Arredondar para baixo evita que um valor logo abaixo de 80% apareça como "80%" na cor normal.

São funções puras, sem DOM, então os testes unitários cobrem diretamente os casos de borda de R6.

### Tela (`src/views/goals.js`, novo) e rota (`src/app.js`)

`ROUTES` ganha `{ path: 'metas', label: 'Metas', icon: '◎', render: (root, store, ctx) => renderGoals(root, store, ctx) }`. O roteador já passa `{ month: currentMonth(today) }`, o mesmo mês de Despesas, e redesenha a cada `hashchange`, o que entrega R8 sem ligação extra. `renderGoals` se redesenha depois de cada definição, alteração ou remoção, como as outras telas.

Mockup (dados de exemplo, 06/12/2026):

    ┌──────────────┬─────────────────────────────────────────────────────────────┐
    │ ▣ Despesas   │  Metas                                                      │
    │              │  dezembro de 2026                                           │
    │ ◧ Despesas   │                                                             │
    │ ◈ Categorias │  ┌───────────────────────────────────────────────────────┐  │
    │ ◎ Metas  ◀── │  │ ● Alimentação          R$ 334,90 de R$ 800,00    41%  │  │
    │              │  │ [██████████░░░░░░░░░░░░░░░░░░░░░░░░░░░] (accent)      │  │
    │              │  │                                    Alterar · Remover  │  │
    │              │  ├───────────────────────────────────────────────────────┤  │
    │              │  │ ● Lazer                 R$ 64,00 de R$ 70,00     91%  │  │
    │              │  │ [███████████████████████████████████░░] (amarelo)     │  │
    │              │  │                                    Alterar · Remover  │  │
    │              │  ├───────────────────────────────────────────────────────┤  │
    │              │  │ ● Transporte            R$ 28,90 de R$ 25,00    115%  │  │
    │              │  │ [█████████████████████████████████████] (vermelho)    │  │
    │              │  │ Acima da meta                      Alterar · Remover  │  │
    │              │  └───────────────────────────────────────────────────────┘  │
    │              │                                                             │
    │              │  Sem meta                                                   │
    │              │  ┌───────────────────────────────────────────────────────┐  │
    │              │  │ ● Casa   R$ 186,75 neste mês  [ Meta (R$) ] [Definir meta]│
    │              │  └───────────────────────────────────────────────────────┘  │
    │ v0.2.0       │                                                             │
    └──────────────┴─────────────────────────────────────────────────────────────┘

    Alterar numa linha de meta troca os botões por:  [ 800,00 ] [Salvar] [Cancelar]
    e um valor inválido aparece embaixo, em vermelho:  Informe um valor de meta maior que zero.

Marcação e ganchos de teste:

- `header.page-head` com `h1` `Metas` e `monthLabel(month)` (como em Despesas).
- `ul.card.goal-list[data-testid="goal-list"]` com um `li[data-testid="goal-row"][data-category="<id>"]` por meta: bolinha, nome, `[data-testid="goal-spent"]` (`R$ x de R$ y`), percentual, `div.bar[role="progressbar"][data-status][aria-valuenow][aria-valuemin="0"][aria-valuemax="100"]` com um `span` interno de `width` `min(percentual, 100)%`, e os botões `Alterar` / `Remover` (`button.link`, `aria-label="Alterar meta de <nome>"` / `"Remover meta de <nome>"`).
- `p.empty[data-testid="no-goals"]` `Nenhuma meta definida.` quando o mapa está vazio.
- `h2` `Sem meta` e `ul.card[data-testid="no-goal-list"]` com `li[data-testid="no-goal-row"]`: bolinha, nome, gasto do mês, `form[data-testid="goal-form"]` com `input name="amount" type="number" step="0.01" min="0.01"` (`aria-label="Meta de <nome>"`), botão de envio `Definir meta` e `p.form-error[role="alert"]`. O formulário de `Alterar` reaproveita o mesmo `goal-form` dentro da linha de meta, com `Salvar` / `Cancelar`.
- Todo texto que vem dos dados passa por `escapeHtml`, como nas telas existentes.

Estilos (`src/style.css`, só acréscimos): `.bar` (trilho de 8px, fundo `var(--line)`, cantos arredondados), `.bar > span` preenchido com `var(--accent)` por padrão, `.bar[data-status="near"] > span { background: #eab308 }`, `.bar[data-status="over"] > span { background: #d14343 }` (o vermelho que o app já usa para erros), e `.over-label` nesse vermelho. Nenhuma regra existente é editada, então Despesas e Categorias continuam com a mesma aparência (R12).

### Testes

- `tests/goals.test.js`: casos de borda de `goalStatus` / `goalPercent` / `monthSpent` (R5, R6).
- `tests/store.test.js`, só blocos `it` novos: definir, alterar e remover meta, valores inválidos recusados, persistência entre `createStore` (R2 a R4, R9), estado da 0.1.0 sem `goals` (R10), metas do seed e `reset()` (R11).
- `tests/goals-view.test.js`: via `mountApp` com `#/metas` e `today = 2026-12-06`, verificar a rota e o link ativo (R1), as três linhas do seed com seus textos e `data-status` (R5, R6, R11), Casa em `Sem meta` (R7), definir, alterar e remover pelos formulários (R2 a R4), e uma despesa adicionada pelo store aparecendo no próximo render (R8).

### Documentos e release

`README.md` ("How it is built" passa a listar Metas e `src/goals.js`), entrada `0.2.0` no `CHANGELOG.md`, versão `0.2.0` no `package.json`, PR para `main`, tag `v0.2.0` (R13).

## Areas of concern

- **Dados salvos pela 0.1.0 (R10).** Quem já visitou a demo tem um estado sem o campo `goals`, e `load()` devolve esse estado como está. *Mitigação:* toda leitura de meta usa `state.goals ?? {}`, `setGoal` cria o campo quando falta, e um teste do store grava um JSON no formato da 0.1.0 e verifica que ele carrega com os dados intactos. Esses visitantes não vão ver as metas de exemplo (intent D8). Isso é esperado, e o README e o CHANGELOG dizem isso.
- **Valor de `goals` quebrado ou adulterado** (por exemplo uma string ou números negativos no `localStorage`). *Mitigação:* a tela só mostra entradas cuja chave é uma categoria existente e cujo valor é um número finito > 0. As outras são ignoradas, então a tela nunca quebra. Metas de ids de categoria desconhecidos também são ignoradas (hoje o app não exclui categorias).
- **Arredondamento nas bordas de 80% e 100%** (por exemplo 0,1 + 0,2). *Mitigação:* `goalStatus` compara centavos inteiros, e os casos exatos de borda de R6 são testes unitários.
- **Virada de mês em UTC.** `currentMonth` usa `toISOString()`, então depois das 21h do último dia do mês, no horário de Brasília, o app já mostra o mês seguinte. *Mitigação:* Metas usa o mesmo `ctx.month` de Despesas, então as duas telas sempre concordam. Mudar essa regra está fora do escopo (o intent exige a regra de Despesas).
- **As metas de exemplo só fazem sentido em dezembro de 2026.** Em outros meses, as metas do seed mostram R$ 0,00 gastos. *Mitigação:* isso foi aceito no intent D8. Os testes fixam `today` em 06/12/2026.
- **Cor como único sinal (acessibilidade).** *Mitigação:* o percentual em texto, `Acima da meta`, `role="progressbar"` com `aria-valuenow`, e `data-status` para os testes.
- **Regressões em Despesas/Categorias (R12).** *Mitigação:* os testes existentes não são editados, e o CSS só recebe acréscimos. O revisor deve conferir que o diff de `expenses.js`, `categories.js` e dos testes existentes está vazio.
- **Um dado do intent.** O intent diz que o "Total do mês" é R$ 614,05, mas as despesas de exemplo somam R$ 614,55, e `tests/app.test.js` verifica 614.55. Esta spec usa os valores corretos (ver D4).
- **Screenshots.** O projeto não tem comando de screenshot nem preview local, então as telas atuais de Despesas e Categorias não são capturadas automaticamente. *Mitigação:* anexá-las à mão. O mockup de Metas acima descreve a tela nova.
- **Privacidade.** As metas ficam no `localStorage` do navegador, como o resto dos dados. Nenhum dado novo sai do dispositivo.

## Open questions

**D1. Remover uma meta deve pedir confirmação?**
**Recommended:** não. `Remover` age na hora, como remover uma despesa em Despesas. Remover só apaga um valor fácil de digitar de novo, e as despesas nunca são tocadas.

**D2. As linhas de `Sem meta` devem mostrar o gasto do mês?**
**Recommended:** sim (como em R7). Custa uma soma e ajuda a pessoa a escolher uma meta realista ("Casa: R$ 186,75 neste mês").

**D3. Qual versão esta release recebe?**
**Recommended:** `0.2.0` (tag `v0.2.0`). É uma funcionalidade nova, sem quebrar os dados salvos, então é um incremento minor sobre a 0.1.0.

**D4. O "R$ 614,05" do intent deve ser corrigido?**
**Recommended:** sim. Considerar R$ 614,55 como o total correto (é a soma das despesas de exemplo e o que o teste existente verifica), e corrigir o número em `intent.md` / `intent.pt-BR.md` na próxima edição do intent. Isso não muda nenhum requisito.

**D5. Qual ícone a entrada Metas do menu usa?**
**Recommended:** `◎`, um caractere geométrico da mesma família de `◧` e `◈`, sem asset novo nem fonte de ícones.
