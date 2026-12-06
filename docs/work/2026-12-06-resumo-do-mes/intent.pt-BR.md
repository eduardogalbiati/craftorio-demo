---
item: 2026-12-06-resumo-do-mes
stage: intent
status: accepted
date: 2026-12-06
source: intent.md
approver: Eduardo Galbiati
---

# Intenção: Resumo do mês

## Problema

Desde que Metas foi publicada (0.2.0), a pessoa que controla seus gastos no app vê uma categoria sem meta sumir de todos os subtotais, porque nenhuma tela mostra quanto ela gastou em cada categoria no mês: Despesas mostra só o total do mês, Metas soma só as categorias que têm meta e Categorias conta despesas sem mostrar valores.

Com os dados de exemplo, dezembro de 2026 fica assim:

- **Despesas** mostra "Total do mês" R$ 614,15 e a lista de despesas, sem separar por categoria (`src/views/expenses.js`).
- **Metas** mostra "Gasto no mês contra as metas" R$ 427,80 de R$ 895,00, cobrindo só Alimentação, Lazer e Transporte (`src/views/goals.js`).
- **Casa** não tem meta, então seus R$ 186,75 (cerca de 30% do mês) aparecem só como uma linha em "Sem meta" na tela Metas e nunca entram num subtotal.
- **Categorias** mostra quantas despesas cada categoria tem, não quanto foi gasto (CHANGELOG 0.1.0).

Para saber para onde foi o dinheiro, a pessoa precisa somar a lista de Despesas à mão.

## Resultado proposto

Com o item pronto, o dono consegue conferir, no app publicado e com os dados de exemplo:

- Cada categoria com meta mostra, ao lado do valor, a mesma situação da meta que Metas mostra para ela (Alimentação "Dentro da meta", Lazer "Perto do limite", Transporte "Acima da meta" com os dados de exemplo), e uma categoria sem meta (Casa) não mostra situação (D4).

- Um lugar do app mostra, para o mês atual, todas as categorias com o valor gasto em cada uma, inclusive as que não têm meta (Casa: R$ 186,75).
- Os valores desse lugar somam exatamente o "Total do mês" mostrado em Despesas (R$ 614,15 com os dados de exemplo).
- Para uma categoria com meta, o valor gasto é o mesmo que Metas mostra para ela.
- Incluir ou remover uma despesa em Despesas muda esse lugar na próxima vez que ele é aberto.
- Despesas, Categorias e Metas continuam funcionando como hoje, e `npm test` passa.

## Usuários e sistemas afetados

- **Usuários:** a pessoa que controla seus gastos no navegador (o app não tem contas; cada navegador tem seus próprios dados).
- **Telas:** o menu lateral e o roteador (`src/app.js`, `ROUTES`); Despesas, como referência do total do mês; Metas, como referência do valor gasto por categoria com meta. Categorias é só lida.
- **Código:** `src/store.js` (despesas, categorias e metas no `localStorage`, só leitura); `src/goals.js` (`monthSpent`, `goalStatus`, `validGoals`, a conta do mês que Metas já usa); `src/format.js` (formatação de dinheiro e de mês).
- **Testes:** `tests/`, um arquivo por módulo ou tela; o novo comportamento ganha o seu.
- **Entrega:** o workflow feature (pull request para `main`, CI roda testes e build), o workflow Deploy (tag de release para o GitHub Pages), o `CHANGELOG.md` e o portal de documentos, que lê `docs/work/`.

## Restrições

- **Os dados continuam como estão:** a chave `craftorio-demo:v1` do `localStorage` e o formato dela não mudam; um estado salvo pela 0.1.0 (sem `goals`) precisa continuar abrindo sem erro. O resumo só lê os dados.
- **Os mesmos números em todo lugar:** os valores precisam bater, centavo por centavo, com o total de Despesas e com Metas (a mesma regra de mês e o mesmo arredondamento em centavos inteiros).
- **Sem backend:** o app é um site estático no GitHub Pages; tudo roda no navegador.
- **Processo:** a mudança passa por pull request para `main` com a CI verde e sai numa tag de release `vX.Y.Z` com uma entrada no `CHANGELOG.md`.
- **Suposição:** nenhuma dependência nova em produção; o projeto não tem nenhuma hoje (só `vite`, `vitest` e `jsdom` como dependências de desenvolvimento).
- **Hipótese, não confirmada:** não se conhece nenhum prazo; nada do que foi consultado (os documentos deste item, `CHANGELOG.md`, `.craftorio/project.yaml`) define uma data ou liga o item a uma release específica. Se o dono tiver um prazo, ele substitui esta linha.

## Perguntas em aberto

**D1. Onde fica o resumo: numa tela própria no menu ou num bloco dentro de Despesas?**
**Recommended:** numa tela própria, com mais uma entrada em `ROUTES`: o app foi feito para que uma tela seja uma rota e um arquivo de view, e Despesas fica como está.

**D2. O resumo compara o mês com o anterior?**
**Recommended:** não neste item: nenhuma tela mostra outro mês hoje, e a dor é não ver a divisão por categoria; a comparação pode ser um item futuro.

**D3. A pessoa pode escolher outro mês?**
**Recommended:** não, só o mês atual, como em Despesas e Metas; escolher o mês mudaria todas as telas e merece um item próprio.

**D4. Uma categoria com meta mostra no resumo a situação da meta (dentro / perto / acima)?**
**Recommended:** sim, com a mesma situação que Metas calcula (`goalStatus`), para que o resumo responda "para onde foi o dinheiro" e "estou dentro das metas" num só lugar, sem regras novas.

**D5. As categorias sem despesa no mês aparecem na lista (com R$ 0,00)?**
**Recommended:** sim: listar todas as categorias torna "todas as categorias estão lá" verificável e mostra ao dono onde nada foi gasto.

**D6. Para onde vão as despesas cuja categoria não existe mais?**
**Recommended:** para uma linha "Sem categoria", como Despesas já mostra "—" para elas, para que o resumo continue somando o total do mês.
