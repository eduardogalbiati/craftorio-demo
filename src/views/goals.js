// The Metas screen: one monthly goal per category, the month spent against it with a progress bar
// (ok / near / over), and the categories without a goal under "Sem meta", each with a form to set one.
// A goal row's "Alterar" swaps its buttons for the same form, filled with the current goal.
import { formatMoney, monthLabel } from '../format.js';
import { escapeHtml } from '../html.js';
import { goalPercent, goalRemaining, goalStatus, monthSpent, validGoals } from '../goals.js';

const STATUS_TEXT = { ok: 'Dentro da meta', near: 'Perto do limite', over: 'Acima da meta' };

function goalForm(category, { value = '', submit, cancel = false }) {
  const name = escapeHtml(category.name);
  return `<form class="goal-form" data-testid="goal-form" data-category="${escapeHtml(category.id)}" novalidate>
    <input name="amount" type="number" step="0.01" min="0.01" placeholder="Meta (R$)" aria-label="Meta de ${name}" value="${escapeHtml(value)}" />
    <button type="submit">${submit}</button>
    ${cancel ? '<button type="button" class="link" data-cancel>Cancelar</button>' : ''}
    <p class="form-error" role="alert" hidden></p>
  </form>`;
}

function goalRow(category, goal, spent, editing) {
  const name = escapeHtml(category.name);
  const status = goalStatus(spent, goal);
  const percent = goalPercent(spent, goal);
  const fill = Math.min(percent, 100);
  const statusText = status === 'over' ? `<span class="over-label">${STATUS_TEXT.over}</span>` : STATUS_TEXT[status];
  const remaining = goalRemaining(spent, goal);
  const rest = status === 'over' ? `${formatMoney(-remaining)} acima` : `Restam ${formatMoney(remaining)}`;
  return `<li class="card goal" data-testid="goal-row" data-category="${escapeHtml(category.id)}">
    <div class="goal-head">
      <h3 class="goal-name grow"><span class="dot" style="background:${escapeHtml(category.color)}"></span>${name}</h3>
      ${editing ? '' : `<button type="button" class="link" data-edit="${escapeHtml(category.id)}" aria-label="Alterar meta de ${name}">Alterar</button>
      <button type="button" class="link" data-remove-goal="${escapeHtml(category.id)}" aria-label="Remover meta de ${name}">Remover</button>`}
    </div>
    ${editing ? goalForm(category, { value: String(goal), submit: 'Salvar', cancel: true }) : ''}
    <p class="goal-amount" data-testid="goal-spent"><strong>${formatMoney(spent)}</strong> de ${formatMoney(goal)}</p>
    <div class="bar" role="progressbar" data-status="${status}" aria-label="Progresso da meta de ${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${fill}" aria-valuetext="${percent}% da meta, ${STATUS_TEXT[status].toLowerCase()}"><span style="width:${fill}%"></span></div>
    <div class="goal-foot">
      <span class="goal-status" data-status="${status}"><span class="dot"></span>${percent}% · ${statusText}</span>
      <span>${rest}</span>
    </div>
  </li>`;
}

function noGoalRow(category, spent) {
  return `<li class="card goal unset" data-testid="no-goal-row" data-category="${escapeHtml(category.id)}">
    <div class="goal-head">
      <h3 class="goal-name"><span class="dot" style="background:${escapeHtml(category.color)}"></span>${escapeHtml(category.name)}</h3>
      <p class="muted grow">${formatMoney(spent)} neste mês</p>
      ${goalForm(category, { submit: 'Definir meta' })}
    </div>
  </li>`;
}

export function renderGoals(root, store, ctx, editing = null) {
  const { month } = ctx;
  const categories = store.categories();
  const goals = validGoals(store.goals(), categories);
  const spentOf = (id) => monthSpent(store.expenses(), id, month);
  const withGoal = categories.filter((c) => Object.hasOwn(goals, c.id));
  const withoutGoal = categories.filter((c) => !Object.hasOwn(goals, c.id));
  const totalSpent = withGoal.reduce((sum, c) => sum + spentOf(c.id), 0);
  const totalGoal = withGoal.reduce((sum, c) => sum + goals[c.id], 0);

  root.innerHTML = `
    <header class="page-head">
      <div>
        <h1>Metas</h1>
        <p class="muted">${escapeHtml(monthLabel(month))}</p>
      </div>
      ${withGoal.length === 0 ? '' : `<div class="total-card goals-total" data-testid="goals-total">
        <span>Gasto no mês contra as metas</span>
        <strong>${formatMoney(totalSpent)} de ${formatMoney(totalGoal)}</strong>
        <span>${goalPercent(totalSpent, totalGoal)}% do total das metas</span>
      </div>`}
    </header>

    <section aria-labelledby="com-meta">
      <h2 class="section-title" id="com-meta">Categorias com meta</h2>
      ${withGoal.length === 0
        ? '<p class="empty card" data-testid="no-goals">Nenhuma meta definida.</p>'
        : `<ul class="goal-list" data-testid="goal-list">${withGoal.map((c) => goalRow(c, goals[c.id], spentOf(c.id), editing === c.id)).join('')}</ul>`}
    </section>

    ${withoutGoal.length === 0 ? '' : `<section aria-labelledby="sem-meta">
      <h2 class="section-title" id="sem-meta">Sem meta</h2>
      <ul class="goal-list" data-testid="no-goal-list">${withoutGoal.map((c) => noGoalRow(c, spentOf(c.id))).join('')}</ul>
    </section>`}
  `;

  if (editing) root.querySelector(`[data-testid="goal-row"] .goal-form input`)?.focus();

  const rerender = (next = null) => renderGoals(root, store, ctx, next);

  root.querySelectorAll('[data-testid="goal-form"]').forEach((form) =>
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      try {
        store.setGoal(form.dataset.category, form.elements.namedItem('amount').value);
        rerender();
      } catch (err) {
        const box = form.querySelector('.form-error');
        box.textContent = err.message;
        box.hidden = false;
      }
    }),
  );
  root.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', () => rerender()));
  root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => rerender(b.dataset.edit)));
  root.querySelectorAll('[data-remove-goal]').forEach((b) =>
    b.addEventListener('click', () => {
      store.removeGoal(b.dataset.removeGoal);
      rerender();
    }),
  );
}
