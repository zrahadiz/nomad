export function normalizeBudgetMonth(
  date: string | null | undefined,
): string | null {
  if (!date || date.length < 7) return null;

  const month = `${date.slice(0, 7)}-01`;

  if (!/^\d{4}-\d{2}-01$/.test(month)) return null;

  const parsed = new Date(`${month}T00:00:00.000Z`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== month
  ) {
    return null;
  }

  return month;
}
