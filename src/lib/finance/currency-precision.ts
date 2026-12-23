const currencyDecimalDigits: Record<string, number> = {
  IDR: 0,
  JPY: 0,
  KRW: 0,
  MYR: 2,
  USD: 2,
  AUD: 2,
  SGD: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  KWD: 3,
  BHD: 3,
  OMR: 3,
};

/** Returns the standard number of decimal places for a currency. */
export function getCurrencyDecimalDigits(currency: string): number {
  const normalizedCurrency = currency.toUpperCase();

  return (
    currencyDecimalDigits[normalizedCurrency] ??
    new Intl.NumberFormat("en", {
      style: "currency",
      currency: normalizedCurrency,
    }).resolvedOptions().maximumFractionDigits
  );
}
