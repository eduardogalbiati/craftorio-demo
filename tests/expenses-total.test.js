import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from '../src/store.js';
import { renderExpenses } from '../src/views/expenses.js';

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

// The month total card shows the label and the amount (the expense count, #58, is
// covered in expenses-count.test.js).
describe('Despesas month total card', () => {
  let root;
  beforeEach(() => {
    document.body.innerHTML = '<main></main>';
    root = document.querySelector('main');
  });

  it('shows the label and the total', () => {
    renderExpenses(root, createStore(memoryStorage()), { month: '2026-12' });
    const card = root.querySelector('[data-testid="month-total"]');
    const text = card.textContent.replace(/\s+/g, ' ').trim();
    expect(text).toContain('Total do mês');
    expect(text).toContain('R$ 614,55');
  });
});
