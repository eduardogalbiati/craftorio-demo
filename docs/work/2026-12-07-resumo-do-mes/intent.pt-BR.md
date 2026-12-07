---
item: 2026-12-07-resumo-do-mes
stage: intent
status: accepted
date: 2026-12-07
source: intent.md
approver: Eduardo Galbiati [Cazeh]
---

# Intenção: Resumo do mês

## Problema

Quem usa o Despesas não consegue ver de relance para onde foi o dinheiro no mês: nenhuma tela coloca lado a lado o gasto do mês em cada categoria, com sua fatia do total. Assim, a pessoa não sabe qual categoria levou a maior parte do dinheiro.

Como isso aparece hoje, com os dados de exemplo do app (dezembro de 2026, total de R$ 614,05):

- **Despesas** (`#/despesas`) mostra as despesas do mês uma a uma e um único número, o "Total do mês" (R$ 614,05). Para saber que Alimentação levou R$ 334,90, mais da metade do mês, a pessoa precisa achar e somar à mão Mercado (R$ 312,40) e Padaria (R$ 22,50).
- **Categorias** (`#/categorias`) mostra nome, cor e número de despesas de cada categoria em todos os meses ("2 despesas"), sem valor e sem mês.
- **Metas** (`#/metas`) mostra, sim, o gasto de cada categoria no mês atual, mas como tela de acompanhamento de metas: as categorias com meta (Alimentação, Lazer, Transporte) ficam numa seção e Casa (R$ 186,75) fica em outra, sob "Sem meta". O cartão de total soma só as categorias com meta ("R$ 427,80 de R$ 895,00"), então deixa Casa de fora. A tela também não mostra a fatia do mês nem gráfico, e não ordena as categorias pelo gasto.

Por que agora: desde a 0.2.0 o app registra as despesas e as limita por categoria, mas ainda não dá uma visão do mês como um todo, que é exatamente o que o dono pediu ("Quero ver para onde foi o meu dinheiro no mês").

## Resultado proposto

Quando o item estiver pronto, o dono consegue conferir tudo isto no app publicado:

- O menu lateral tem um item novo, **Resumo do mês**, junto de Despesas, Categorias e Metas. Ele abre uma tela própria.
- A tela mostra o mês atual (o mesmo rótulo de mês de Despesas, por exemplo "dezembro de 2026") e o total do mês. Esse total é o mesmo valor do "Total do mês" de Despesas.
- Para cada categoria, a tela mostra quanto foi gasto nela no mês atual, em reais. Esse valor é a soma das despesas do mês daquela categoria, as mesmas que Despesas lista. Os valores das categorias somam o total do mês.
- Um gráfico mostra como o total do mês se divide entre as categorias, cada uma na sua cor. Com os dados de exemplo, Alimentação é visivelmente a maior parte (R$ 334,90), seguida de Casa (R$ 186,75), Lazer (R$ 64,00) e Transporte (R$ 28,90).
- Os valores podem ser lidos como texto, não só pelo gráfico, para que um leitor de tela ou quem não distingue as cores também os receba.
- Um mês sem despesas mostra uma mensagem clara de vazio em vez de um gráfico vazio.
- Adicionar ou remover uma despesa em Despesas muda o resumo na próxima vez que a tela é aberta.
- Despesas, Categorias e Metas ficam com a aparência e o comportamento de hoje. Despesas continua sendo a tela que abre primeiro.

## Usuários e sistemas afetados

- **Pessoas que usam o app** (os visitantes da demo publicada no GitHub Pages). Elas leem o resumo. Não há contas: cada navegador guarda os próprios dados.
- **Menu lateral e roteador** (`src/app.js`, `ROUTES`): recebem a entrada e a rota de Resumo do mês.
- **Nova tela Resumo do mês** (um arquivo novo em `src/views/`): o total do mês, o valor por categoria e o gráfico.
- **Armazenamento de dados** (`src/store.js`): só leitura. O resumo usa as categorias `{ id, name, color }` e as despesas já salvas no `localStorage` sob `craftorio-demo:v1`. Nenhum dado novo é salvo.
- **Cálculo de mês** (`src/goals.js` `monthSpent`, `src/format.js` `monthOf`, `monthLabel`, `formatMoney`): as regras existentes de "gasto de uma categoria num mês" e de formatação de dinheiro e mês, com as quais o resumo precisa concordar.
- **Despesas, Categorias, Metas** (`src/views/`): não mudam. O resumo precisa mostrar os mesmos valores do total de Despesas e do valor por categoria de Metas.
- **Testes** (`tests/`, Vitest + jsdom, `npm test`): testes novos para a tela de resumo. O `tests/app.test.js` pode precisar cobrir a nova entrada do menu. Os testes existentes continuam passando.
- **CI e release** (`.github/workflows/ci.yml`, `deploy.yml`): a mudança chega por um pull request que roda os testes e o build, e é publicada com uma tag `vX.Y.Z` na `main`.
- **Documentos**: `README.md` (que lista as telas), `CHANGELOG.md` e a pasta deste item, `docs/work/2026-12-07-resumo-do-mes/`.

## Restrições

- **Sem backend.** O app é um site estático publicado no GitHub Pages, e todos os dados ficam no `localStorage` do navegador.
- **Dados salvos continuam funcionando.** Este é um compromisso que o app já assume, não um pedido novo do dono: o `CHANGELOG.md` (0.2.0) diz que navegadores com dados salvos pela 0.1.0 mantêm seus dados, e o `src/store.js` trata `goals` como opcional. Estados salvos pela 0.1.0 (sem metas) e pela 0.2.0 precisam abrir o resumo sem erros. Isso não custa nada a mais a este item, porque o resumo só lê categorias e despesas, que existem nos dois formatos, e não muda o formato salvo.
- **Despesas, Categorias e Metas não podem mudar**: nem o comportamento nem os testes. A rota padrão continua sendo Despesas (`ROUTES[0]`).
- **Os números precisam bater** com o resto do app: uma despesa pertence ao mês da sua data (`YYYY-MM`), o mês atual vem da data de hoje, e os valores são somados do mesmo jeito que Despesas e Metas somam.
- **Valores em reais**, no formato de dinheiro do app (pt-BR, BRL). O texto da interface é em português.
- **Hoje não há dependências de runtime**: o `package.json` tem só `devDependencies` (Vite, Vitest, jsdom). Uma biblioteca de gráficos seria a primeira do app (ver D6).
- **Fluxo do repositório**: um pull request para a `main` com `npm test` e o build passando no CI, e release por tag.
- **Não há comando de screenshot**: o projeto não tem ferramenta de captura (`package.json`, `.craftorio/`), então as telas são anexadas à mão.
- O dono não informou prazo nem orçamento.

## Perguntas em aberto

**D1. O resumo mostra só o mês atual, ou a pessoa pode ver meses anteriores?**
**Escolhido:** só o mês atual, como Despesas e Metas. O dono disse "no mês", e o app ainda não tem navegação entre meses em lugar nenhum. Ver meses passados é uma necessidade separada para as três telas. Observação: no começo do mês (hoje é 7 de dezembro) o resumo terá pouca coisa.

**D2. Categorias sem gasto no mês aparecem?**
**Escolhido:** sim na lista, com R$ 0,00 e depois das outras, mas não no gráfico, onde uma fatia zero seria invisível de qualquer jeito. A pessoa vê que a categoria existe e não levou nada.

**D3. Além do valor, cada categoria mostra sua fatia do total do mês?**
**Escolhido:** sim, como percentual inteiro (Alimentação 54%). "Para onde foi meu dinheiro" é uma pergunta sobre proporções, e o percentual é o que o gráfico mostra visualmente.

**D4. Em que ordem as categorias aparecem?**
**Escolhido:** pelo valor gasto, do maior para o menor, e por nome (pt-BR, como em Categorias) quando dois valores forem iguais. A resposta a "para onde foi" vem primeiro.

**D5. O resumo mostra também as metas?**
**Escolhido:** não. Metas já mostra as metas com suas barras, e o dono pediu só o gasto por categoria. Deixar as metas de fora mantém a tela simples e Metas sem mudança.

**D6. Que tipo de gráfico, e pode entrar uma biblioteca de gráficos?**
**Escolhido:** o tipo de gráfico é decisão da spec, mas ele precisa facilitar a comparação da fatia de cada categoria e usar as cores das categorias. Sem biblioteca: o app não tem dependências de runtime, e um único gráfico pode ser feito com HTML/CSS ou SVG inline. Isso mantém o bundle pequeno e evita uma dependência nova para manter.

**D7. Onde Resumo do mês entra no menu?**
**Escolhido:** por último, depois de Metas. A ordem atual e a tela padrão (Despesas) não mudam, e os testes existentes ficam como estão.

**D8. A pessoa pode clicar numa categoria do resumo para ver as despesas dela?**
**Escolhido:** não neste item. Despesas não tem filtro por categoria hoje, então isso exigiria mudar Despesas, o que é uma restrição aqui. Pode ser um item futuro.
