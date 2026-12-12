import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from '../src/store.js';
import { renderExpenses } from '../src/views/expenses.js';

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

// The month total card also says how many expenses the month has (#58).
describe('Despesas month count', () => {
  let root;
  beforeEach(() => {
    document.body.innerHTML = '<main></main>';
    root = document.querySelector('main');
  });

  function countText() {
    const el = root.querySelector('[data-testid="month-total"] [data-testid="month-count"]');
    return el === null ? null : el.textContent.replace(/\s+/g, ' ').trim();
  }

  function addThroughForm(fields) {
    const form = root.querySelector('[data-testid="add-expense"]');
    form.querySelector('[name="date"]').value = fields.date;
    form.querySelector('[name="description"]').value = fields.description;
    form.querySelector('[name="amount"]').value = fields.amount;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('shows "5 despesas" inside the month total card for December 2026 in the seed', () => {
    renderExpenses(root, createStore(memoryStorage()), { month: '2026-12' });
    expect(countText()).toBe('5 despesas');
  });

  it('follows the shown month: "2 despesas" for November 2026', () => {
    renderExpenses(root, createStore(memoryStorage()), { month: '2026-11' });
    expect(countText()).toBe('2 despesas');
  });

  it('uses the singular for a month with one expense', () => {
    const store = createStore(memoryStorage());
    store.addExpense({ date: '2027-01-10', description: 'Farmácia', amount: '35.9', categoryId: 'food' });
    renderExpenses(root, store, { month: '2027-01' });
    expect(countText()).toBe('1 despesa');
  });

  it('says "Nenhuma despesa" for a month without expenses', () => {
    renderExpenses(root, createStore(memoryStorage()), { month: '2027-03' });
    expect(countText()).toBe('Nenhuma despesa');
  });

  it('updates the count after adding an expense through the form', () => {
    renderExpenses(root, createStore(memoryStorage()), { month: '2026-12' });
    addThroughForm({ date: '2026-12-09', description: 'Farmácia', amount: '35.90' });
    expect(root.querySelectorAll('[data-testid="expense-row"]').length).toBe(6);
    expect(countText()).toBe('6 despesas');
  });

  it('updates the count after removing an expense, down to the singular and to none', () => {
    renderExpenses(root, createStore(memoryStorage()), { month: '2026-11' });
    root.querySelector('[data-remove]').click();
    expect(countText()).toBe('1 despesa');
    root.querySelector('[data-remove]').click();
    expect(countText()).toBe('Nenhuma despesa');
  });
});
