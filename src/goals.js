// Goal arithmetic, with no DOM: the month spent in a category, a goal's status and percentage,
// and which saved goals are usable. A goal is a monthly amount in reais per category id.
import { monthOf } from './format.js';

const cents = (value) => Math.round(Number(value) * 100);

export function monthSpent(expenses, categoryId, month) {
  return expenses
    .filter((e) => e.categoryId === categoryId && monthOf(e.date) === month)
    .reduce((sum, e) => sum + e.amount, 0);
}

// 'over' above the goal, 'near' from 80% of it, 'ok' below; compared in whole cents.
export function goalStatus(spent, goal) {
  const s = cents(spent);
  const g = cents(goal);
  if (s > g) return 'over';
  if (s * 100 >= g * 80) return 'near';
  return 'ok';
}

// The share of the goal spent, rounded down: 64 of 70 is 91.
export function goalPercent(spent, goal) {
  return Math.floor((cents(spent) * 100) / cents(goal));
}

// Only goals of existing categories with a finite amount above zero.
export function validGoals(goals, categories) {
  const ids = new Set(categories.map((c) => c.id));
  return Object.fromEntries(
    Object.entries(goals ?? {}).filter(([id, amount]) => ids.has(id) && typeof amount === 'number' && Number.isFinite(amount) && amount > 0),
  );
}
