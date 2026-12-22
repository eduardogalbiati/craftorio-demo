// Formatting shared by the screens.

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatMoney = (value) => money.format(Number(value) || 0);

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

// '2026-12-05' → '2026-12'; a Date object gives the month of its local date the same way (#78)
export function monthOf(iso) {
  if (iso instanceof Date && !Number.isNaN(iso.getTime())) {
    return `${iso.getFullYear()}-${pad2(iso.getMonth() + 1)}`;
  }
  return String(iso).slice(0, 7);
}

// '2026-12' → 'Dezembro de 2026': the month name with a capital first letter, then ' de ' and the year (team note)
export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  const label = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toLocaleUpperCase('pt-BR') + label.slice(1);
}
