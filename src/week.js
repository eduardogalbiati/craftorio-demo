// Week arithmetic, with no DOM: a week runs Monday to Sunday on the local date, and its summary
// is the total, the count and the total per category of the expenses dated in it (AAAA-MM-DD).
import { cents } from './goals.js';

const pad2 = (n) => String(n).padStart(2, '0');
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function localDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function weekStart(date) {
  return localDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7)));
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return localDate(new Date(y, m - 1, d + n));
}

export function addWeeks(iso, n) {
  return addDays(iso, 7 * n);
}

// The expense's day, cut at the 'T' like formatDate; null when it is not AAAA-MM-DD.
function dayOf(expense) {
  const day = String(expense?.date ?? '').split('T')[0];
  return ISO_DAY.test(day) ? day : null;
}

// byCategory: by total, highest first; a tie by categoryId (the screen breaks ties by name).
export function weekSummary(expenses, start) {
  const end = addDays(start, 6);
  const inWeek = expenses.filter((e) => {
    const day = dayOf(e);
    return day !== null && day >= start && day <= end;
  });
  const perCategory = new Map();
  for (const e of inWeek) perCategory.set(e.categoryId, (perCategory.get(e.categoryId) || 0) + cents(e.amount));
  const byCategory = [...perCategory]
    .sort(([idA, a], [idB, b]) => b - a || String(idA).localeCompare(String(idB)))
    .map(([categoryId, total]) => ({ categoryId, total: total / 100 }));
  const total = inWeek.reduce((sum, e) => sum + cents(e.amount), 0) / 100;
  return { start, end, total, count: inWeek.length, byCategory };
}
