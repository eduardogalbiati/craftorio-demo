// Expense validation, with no storage: the checks an expense must pass before it is saved.
// Pure, so the form can reuse it.

// Returns the clean fields ({ date, description trimmed, amount as a number, categoryId })
// or throws when a field is missing, the amount is not above zero or the category is unknown.
export function validateExpense({ date, description, amount, categoryId }, categories) {
  // A comma is the decimal separator (12,50), and then dots group the thousands (1.234,56).
  const value = Number(typeof amount === 'string' && amount.includes(',') ? amount.replace(/\./g, '').replace(',', '.') : amount);
  if (!date || !String(description || '').trim() || !(value > 0) || !categories.some((c) => c.id === categoryId)) {
    throw new Error('Preencha data, descrição, valor maior que zero e categoria.');
  }
  return { date, description: String(description).trim(), amount: value, categoryId };
}
