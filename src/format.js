// Formatting shared by the screens.

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatMoney = (value) => money.format(Number(value) || 0);

// '2026-12-05' → '05/12/2026'; a date-time such as '2026-12-05T10:30' shows only its date (#57)
export function formatDate(iso) {
  const [y, m, d] = String(iso).split('T')[0].split('-');
  return d && m && y ? `${d}/${m}/${y}` : String(iso);
}

// '2026-12-05' → '2026-12'
export const monthOf = (iso) => String(iso).slice(0, 7);

// '2026-12' → 'dezembro de 2026'
export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
