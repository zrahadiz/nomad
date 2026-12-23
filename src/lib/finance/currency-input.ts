import { getCurrencyDecimalDigits } from "@/lib/finance/currency-precision";

/**
 * Checks whether a user-entered amount follows
 * the decimal precision rules of its currency.
 */
export function isValidCurrencyAmountInput(
  value: string,
  currency: string,
  allowNegative = false,
): boolean {
  const normalizedValue = value.trim();

  const pattern = allowNegative ? /^-?\d*\.?\d*$/ : /^\d*\.?\d*$/;

  if (!pattern.test(normalizedValue)) {
    return false;
  }

  const decimalPart = normalizedValue.split(".")[1];

  if (!decimalPart) {
    return true;
  }

  return decimalPart.length <= getCurrencyDecimalDigits(currency);
}
