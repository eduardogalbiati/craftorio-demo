// Month summary arithmetic, with no DOM: the month total and one row per category with its
// spent, rounded percentage and exact share, largest first. Every comparison is in whole cents.
import { monthOf } from './format.js';
import { cents, monthSpent } from './goals.js';

// Expenses whose category no longer exists, grouped in one row with the project's default colour.
const UNCATEGORIZED = { id: null, name: 'Sem categoria', color: '#64748b' };

const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });

// The share of the total in whole percent: 334.90 of 614.55 is 54; 0 when the total is zero.
export function sharePercent(spent, total) {
  const t = cents(total);
  return t === 0 ? 0 : Math.round((cents(spent) * 100) / t);
}

// '0%' for nothing spent, '< 1%' for a share that rounds to 0, else '<n>%'.
export function shareLabel(spent, total) {
  if (cents(spent) === 0 || cents(total) === 0) return '0%';
  const percent = sharePercent(spent, total);
  return percent === 0 ? '< 1%' : `${percent}%`;
}

// { total, count, rows }: rows sorted by spent (descending), then by name; `share` is unrounded,
// for bar widths; `count` is the number of the month's expenses (per row and in all).
export function monthSummary(expenses, categories, month) {
  const monthExpenses = expenses.filter((e) => monthOf(e.date) === month);
  const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const row = (category, spent, count) => ({
    id: category.id,
    name: category.name,
    color: category.color,
    spent,
    count,
    percent: sharePercent(spent, total),
    share: cents(total) === 0 ? 0 : (cents(spent) * 100) / cents(total),
  });
  const countOf = (categoryId) => monthExpenses.filter((e) => e.categoryId === categoryId).length;

  const rows = categories.map((c) => row(c, monthSpent(expenses, c.id, month), countOf(c.id)));
  const ids = new Set(categories.map((c) => c.id));
  const orphans = monthExpenses.filter((e) => !ids.has(e.categoryId));
  const orphan = orphans.reduce((sum, e) => sum + e.amount, 0);
  if (cents(orphan) !== 0) rows.push(row(UNCATEGORIZED, orphan, orphans.length));

  rows.sort((a, b) => cents(b.spent) - cents(a.spent) || byName(a, b));
  return { total, count: monthExpenses.length, rows };
}
