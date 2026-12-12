import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from '../src/store.js';
import { renderExpenses } from '../src/views/expenses.js';

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

// The month total card says exactly this today: the label and the amount, nothing else.
describe('Despesas month total card', () => {
  let root;
  beforeEach(() => {
    document.body.innerHTML = '<main></main>';
    root = document.querySelector('main');
  });

  it('shows only the label and the total', () => {
    renderExpenses(root, createStore(memoryStorage()), { month: '2026-12' });
    const card = root.querySelector('[data-testid="month-total"]');
    expect(card.children).toHaveLength(2);
    expect(card.textContent.replace(/\s+/g, ' ').trim()).toBe('Total do mês R$ 614,55');
  });
});
