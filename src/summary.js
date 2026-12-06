// The month summary, with no DOM: what was spent per category in a month, in whole cents, with its goal
// status, largest first, plus a "Sem categoria" row for expenses of missing categories. Same rules as Metas.
import { monthOf } from './format.js';
import { cents, goalStatus, monthSpent, validGoals } from './goals.js';

const UNCATEGORIZED = { id: null, name: 'Sem categoria', color: '#64748b', status: null };

export function monthSummary(expenses, categories, goals, month) {
  const valid = validGoals(goals, categories);
  const rows = categories.map((c) => {
    const spent = monthSpent(expenses, c.id, month);
    const status = Object.hasOwn(valid, c.id) ? goalStatus(spent, valid[c.id]) : null;
    return { id: c.id, name: c.name, color: c.color, spentCents: cents(spent), status };
  });
  // Array sort is stable: ties keep the stored category order.
  rows.sort((a, b) => b.spentCents - a.spentCents);

  const ids = new Set(categories.map((c) => c.id));
  const orphan = expenses
    .filter((e) => !ids.has(e.categoryId) && monthOf(e.date) === month)
    .reduce((sum, e) => sum + e.amount, 0);
  // Appended after the sort so it stays last even when it is the largest.
  if (cents(orphan) > 0) rows.push({ ...UNCATEGORIZED, spentCents: cents(orphan) });

  return { rows, totalCents: rows.reduce((sum, r) => sum + r.spentCents, 0) };
}
