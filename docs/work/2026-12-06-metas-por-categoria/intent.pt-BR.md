---
item: 2026-12-06-metas-por-categoria
stage: intent
status: draft
date: 2026-12-06
source: intent.md
---

# Intenção: Metas por categoria

## Problema

Quem usa o Despesas vê quanto gastou no mês, mas não quanto gastou em cada categoria, nem se isso é demais. Assim, não consegue seguir um orçamento mensal por categoria como "Alimentação até R$ 800".

Como isso aparece hoje, com os dados de exemplo do app (dezembro de 2026):

- **Despesas** (`#/despesas`) mostra só a lista do mês e um único número, o "Total do mês" (R$ 614,05). Para saber que Alimentação levou R$ 334,90, a pessoa precisa achar as duas linhas (Mercado R$ 312,40 e Padaria R$ 22,50) e somá-las à mão.
- **Categorias** (`#/categorias`) mostra nome, cor e quantas despesas cada categoria tem em todos os meses ("2 despesas"), sem valor e sem mês.
- Em nenhum lugar do app a pessoa consegue registrar um limite mensal, então nada avisa quando uma categoria chega perto dele ou passa.

Por que agora: despesas e categorias (versão 0.1.0) são todo o produto até aqui. Um limite mensal por categoria é a primeira coisa que transforma o registro do que já foi gasto em algo que orienta os gastos que ainda vêm. É também o próximo item da demonstração do Craftorio.

## Resultado proposto

Quando o item estiver pronto, o dono consegue conferir tudo isto no app publicado:

- O menu lateral tem um item novo, **Metas**, ao lado de Despesas e Categorias, que abre uma tela própria.
- A pessoa consegue definir uma meta de gasto mensal para uma categoria, em reais (por exemplo Alimentação, R$ 800,00). Também consegue alterá-la e removê-la.
- Em Metas, cada categoria com meta mostra a meta e quanto foi gasto nela no mês atual, em reais. O valor gasto é a soma das despesas do mês daquela categoria, as mesmas despesas que a tela Despesas lista para esse mês.
- Cada meta tem uma barra de progresso de gasto ÷ meta. Ela fica na cor normal bem abaixo do limite, **amarela** quando o gasto está perto do limite (ver D1) e **vermelha** quando o gasto passa da meta.
- Adicionar ou remover uma despesa em Despesas muda os valores e as barras de Metas na próxima vez que Metas é aberta.
- As metas continuam lá depois de recarregar a página, como acontece hoje com despesas e categorias.
- Despesas e Categorias têm a mesma aparência e o mesmo comportamento de hoje.

## Usuários e sistemas afetados

- **Pessoas que usam o app** (os visitantes da demonstração publicada no GitHub Pages). Elas definem as metas e as acompanham. Não há contas: cada navegador guarda os próprios dados.
- **Menu lateral e roteador** (`src/app.js`, `ROUTES`): ganham a entrada e a rota de Metas.
- **Nova tela Metas** (um arquivo novo em `src/views/`): as metas do mês atual com o valor gasto e a barra.
- **Armazenamento de dados** (`src/store.js`): hoje guarda só categorias `{ id, name, color }` e despesas no `localStorage`, na chave `craftorio-demo:v1`. As metas também precisam ser guardadas ali. Os dados de exemplo (`SEED`) podem ganhar metas de exemplo (D8).
- **Despesas** (`src/views/expenses.js`) e **Categorias** (`src/views/categories.js`): não mudam. Suas despesas e categorias são o que Metas lê.
- **Testes** (`tests/`, Vitest + jsdom, `npm test`): testes novos para o armazenamento e para a tela Metas. Os testes atuais continuam passando.
- **CI e release** (`.github/workflows/ci.yml`, `deploy.yml`): a mudança chega por um pull request que roda os testes e o build, e é publicada com uma tag `vX.Y.Z` na `main`.
- **Documentos**: `README.md` (que lista as telas), `CHANGELOG.md` e a pasta deste item, `docs/work/2026-12-06-metas-por-categoria/`.

## Restrições

- **Os dados salvos continuam funcionando.** Navegadores que já usaram o app têm um estado salvo em `craftorio-demo:v1` sem nenhuma meta. Esse estado é lido como está, sem ser combinado com os dados de exemplo (`src/store.js`, `load`). Ele precisa continuar abrindo, sem erros e mantendo despesas e categorias. Um estado sem metas simplesmente não tem metas.
- **Sem backend.** O app é um site estático publicado no GitHub Pages, e todos os dados ficam no `localStorage` do navegador.
- **Despesas e Categorias não podem mudar**: nem o comportamento, nem os testes atuais (`tests/app.test.js`, `tests/store.test.js`).
- **Valores em reais**, exibidos com o formato de dinheiro que o app já usa (pt-BR, BRL), como no resto do app. Os textos da interface são em português.
- **Meses** seguem a regra que Despesas usa: o mês atual vem da data de hoje, e uma despesa pertence ao mês da sua data (`YYYY-MM`).
- **Fluxo do repositório**: um pull request para a `main` com `npm test` e o build passando no CI, e a publicação por tag.
- O dono não definiu prazo nem orçamento.

## Perguntas em aberto

**D1. A partir de qual fração da meta a barra fica amarela?**
**Recomendado:** a partir de 80% da meta. É a marca comum de "perto do limite", deixa uma folga real em reais antes do limite e é fácil de explicar na tela.

**D2. Um gasto exatamente igual à meta fica amarelo ou vermelho?**
**Recomendado:** amarelo. O dono pediu vermelho "quando passa", e gastar exatamente a meta ainda está dentro dela. O vermelho começa em qualquer valor acima da meta.

**D3. Categorias sem meta aparecem em Metas?**
**Recomendado:** sim, listadas depois das que têm meta, indicadas como sem meta e com um jeito de definir uma. Assim Metas é o único lugar para gerenciar metas, e uma categoria nova nunca fica esquecida.

**D4. Onde a pessoa define e altera uma meta: em Metas ou em Categorias?**
**Recomendado:** na própria tela Metas. Isso mantém Categorias inalterada (uma restrição), e a meta é definida onde é acompanhada.

**D5. A meta é um valor fixo para todos os meses ou definida mês a mês?**
**Recomendado:** um valor fixo que vale para todos os meses até ser alterado. Combina com o exemplo do dono ("Alimentação até R$ 800") e não exige manutenção todo mês. Metas diferentes por mês podem ser um item futuro.

**D6. Metas mostra só o mês atual, ou a pessoa pode ver meses anteriores?**
**Recomendado:** só o mês atual, como Despesas faz hoje. Navegar entre meses é uma necessidade à parte, das duas telas.

**D7. Quais valores de meta são válidos, e uma meta pode ser removida?**
**Recomendado:** um valor maior que zero, com centavos permitidos, seguindo a regra que o formulário de despesas já usa. A meta pode ser alterada e removida, e removê-la deixa a categoria sem meta. As despesas nunca são afetadas.

**D8. Os dados de exemplo devem incluir metas?**
**Recomendado:** sim, para que quem abre o app pela primeira vez veja os três estados: Alimentação R$ 800 (R$ 334,90 gastos, normal), Lazer R$ 70 (R$ 64,00, amarela) e Transporte R$ 25 (R$ 28,90, vermelha). Isso só aparece em dezembro de 2026, o mês das despesas de exemplo, e só em navegadores sem dados salvos. Navegadores que já têm dados salvos começam sem metas.
