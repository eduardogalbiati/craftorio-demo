// Formatting shared by the screens.

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// A text with a comma is read as Brazilian: the comma is the decimal separator (12,50),
// and then dots group the thousands (1.234,56), the same rule as validateExpense.
export const formatMoney = (value) =>
  money.format(Number(typeof value === 'string' && value.includes(',') ? value.replace(/\./g, '').replace(',', '.') : value) || 0);

const pad2 = (n) => String(n).padStart(2, '0');

// '2026-12-05' → '05/12/2026'; a date-time such as '2026-12-05T10:30' shows only its date (#57);
// a Date object shows its local date the same way (#74)
export function formatDate(iso) {
  if (iso instanceof Date && !Number.isNaN(iso.getTime())) {
    return `${pad2(iso.getDate())}/${pad2(iso.getMonth() + 1)}/${iso.getFullYear()}`;
  }
  const [y, m, d] = String(iso).split('T')[0].split('-');
  return d && m && y ? `${d}/${m}/${y}` : String(iso);
}

// '2026-12-05' → '2026-12'
export const monthOf = (iso) => String(iso).slice(0, 7);

// '2026-12' → 'Dezembro de 2026': the month name with a capital first letter, then ' de ' and the year (team note)
export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  const label = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toLocaleUpperCase('pt-BR') + label.slice(1);
}
