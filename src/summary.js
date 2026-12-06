// Month summary arithmetic, with no DOM: the month total, one row per category sorted by amount
// (with its share of the total and its goal status) and the goal block. Sums and orders in whole cents.
import { monthOf } from './format.js';
import { cents, goalPercent, goalStatus, monthSpent, validGoals } from './goals.js';

export const STATUS_TEXT = { ok: 'Dentro da meta', near: 'Perto do limite', over: 'Acima da meta' };

// The row of expenses whose category no longer exists.
const UNCATEGORIZED = { id: null, name: 'Sem categoria', color: '#64748b' };

// The share of the total, in whole percent: 0 when the total is zero.
export function shareOf(spent, total) {
  const t = cents(total);
  return t === 0 ? 0 : Math.round((cents(spent) * 100) / t);
}

// "55%", or "<1%" when a real amount rounds down to 0.
export function formatShare(share, spent) {
  return share === 0 && cents(spent) > 0 ? '<1%' : `${share}%`;
}

function row(category, spent, total, goal) {
  return {
    id: category.id,
    name: category.name,
    color: category.color,
    spent,
    share: shareOf(spent, total),
    goal,
    status: goal === null ? null : goalStatus(spent, goal),
    percent: goal === null ? null : goalPercent(spent, goal),
  };
}

// Rows with spending first, largest first (ties keep the order of `categories`), then the categories
// with a valid goal and nothing spent; `goals` is null when no goal is valid.
export function monthSummary({ categories, expenses, goals }, month) {
  const list = expenses.filter((e) => monthOf(e.date) === month);
  const total = list.reduce((sum, e) => sum + e.amount, 0);
  const valid = validGoals(goals, categories);
  const ids = new Set(categories.map((c) => c.id));

  // Own keys only: an id like 'constructor' must not read Object.prototype.
  const goalOf = (id) => (Object.hasOwn(valid, id) ? valid[id] : null);
  const all = categories.map((c) => row(c, monthSpent(expenses, c.id, month), total, goalOf(c.id)));
  const orphan = list.filter((e) => !ids.has(e.categoryId)).reduce((sum, e) => sum + e.amount, 0);
  const spentRows = all.filter((r) => cents(r.spent) > 0);
  if (cents(orphan) > 0) spentRows.push(row(UNCATEGORIZED, orphan, total, null));
  spentRows.sort((a, b) => cents(b.spent) - cents(a.spent));
  const idleGoalRows = all.filter((r) => cents(r.spent) <= 0 && r.goal !== null);

  const withGoal = all.filter((r) => r.goal !== null);
  let block = null;
  if (withGoal.length > 0) {
    const spent = withGoal.reduce((sum, r) => sum + r.spent, 0);
    const goal = withGoal.reduce((sum, r) => sum + r.goal, 0);
    const count = { ok: 0, near: 0, over: 0 };
    withGoal.forEach((r) => (count[r.status] += 1));
    block = { count, spent, goal, percent: goalPercent(spent, goal) };
  }

  return { total, rows: [...spentRows, ...idleGoalRows], goals: block };
}
