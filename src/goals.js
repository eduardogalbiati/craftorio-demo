// Goal arithmetic, with no DOM: the month spent in a category, a goal's status and percentage,
// and which saved goals are usable. A goal is a monthly amount in reais per category id.
import { monthOf } from './format.js';

export const cents = (value) => Math.round(Number(value) * 100);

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

// The words for each status, shared by Metas and Resumo so the two screens never drift apart.
export const STATUS_TEXT = { ok: 'Dentro da meta', near: 'Perto do limite', over: 'Acima da meta' };

// The share of the goal spent, rounded down: 64 of 70 is 91.
export function goalPercent(spent, goal) {
  return Math.floor((cents(spent) * 100) / cents(goal));
}

// What is left of the goal in reais, negative above it; subtracted in whole cents (3.3 - 3.3000000000000003 is 0).
export function goalRemaining(spent, goal) {
  return (cents(goal) - cents(spent)) / 100;
}

// A usable goal amount: a finite number that is at least one whole cent.
export const isGoalAmount = (amount) => typeof amount === 'number' && Number.isFinite(amount) && cents(amount) > 0;

// Only goals of existing categories with an amount of at least one cent.
export function validGoals(goals, categories) {
  const ids = new Set(categories.map((c) => c.id));
  return Object.fromEntries(Object.entries(goals ?? {}).filter(([id, amount]) => ids.has(id) && isGoalAmount(amount)));
}
