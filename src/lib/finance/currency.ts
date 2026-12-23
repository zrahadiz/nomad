import { isValidCurrencyAmountInput } from "@/lib/finance/currency-input";
import { getCurrencyDecimalDigits } from "@/lib/finance/currency-precision";

export { getCurrencyDecimalDigits } from "@/lib/finance/currency-precision";

const currencyLocales: Record<string, string> = {
  MYR: "en-MY",
  IDR: "id-ID",
  USD: "en-US",
  JPY: "ja-JP",
  KWD: "en-KW",
};

/**
 * Returns the preferred display locale for a currency.
 */
export function getCurrencyLocale(currency: string): string {
  return currencyLocales[currency.toUpperCase()] ?? "en";
}

/**
 * Converts an integer amount in the currency's smallest unit
 * into a decimal amount.
 */
export function fromMinorUnits(amountMinor: number, currency: string): number {
  const digits = getCurrencyDecimalDigits(currency);
  return amountMinor / 10 ** digits;
}

export function formatMinorToInput(
  amountMinor: number,
  currency: string,
): string {
  return fromMinorUnits(amountMinor, currency).toFixed(
    getCurrencyDecimalDigits(currency),
  );
}

/**
 * Converts a decimal amount into an integer in the currency's
 * smallest unit.
 */
export function toMinorUnits(amount: number, currency: string): number {
  if (!Number.isFinite(amount)) {
    throw new Error("Amount must be a finite number.");
  }

  const digits = getCurrencyDecimalDigits(currency);
  const amountMinor = Math.round(amount * 10 ** digits);

  if (!Number.isSafeInteger(amountMinor)) {
    throw new Error("Amount exceeds the supported range.");
  }

  return amountMinor;
}
export function parseAmountToMinor(
  value: string,
  currency: string,
  allowNegative = false,
) {
  if (!isValidCurrencyAmountInput(value, currency, allowNegative)) {
    return null;
  }

  const amount = Number(value || 0);

  if (!Number.isFinite(amount) || (!allowNegative && amount < 0)) {
    return null;
  }

  try {
    return toMinorUnits(amount, currency);
  } catch {
    return null;
  }
}
