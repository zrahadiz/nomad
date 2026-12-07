import {
  getCurrencyDecimalDigits,
  getCurrencyLocale,
} from "@/lib/finance/currency";

function getAmountSeparators(currency: string) {
  const parts = new Intl.NumberFormat(
    getCurrencyLocale(currency),
  ).formatToParts(12345.6);

  return {
    group: parts.find((part) => part.type === "group")?.value ?? ",",
    decimal: parts.find((part) => part.type === "decimal")?.value ?? ".",
  };
}
export function normalizeAmountInput(
  value: string,
  currency: string,
  allowNegative = false,
): string | null {
  if (!value) return "";

  const { group, decimal } = getAmountSeparators(currency);
  const decimalDigits = getCurrencyDecimalDigits(currency);

  let normalized = value.split(group).join("");

  if (decimal !== ".") {
    normalized = normalized.split(decimal).join(".");
  }

  const pattern = allowNegative ? /^-?\d*\.?\d*$/ : /^\d*\.?\d*$/;

  if (!pattern.test(normalized)) {
    return null;
  }

  const decimalPart = normalized.split(".")[1];

  if (decimalPart && decimalPart.length > decimalDigits) {
    return null;
  }

  if (decimalDigits === 0 && normalized.includes(".")) {
    return null;
  }

  return normalized;
}

export function formatAmountInput(
  value: string,
  currency: string,
  allowNegative = false,
): string {
  if (!value) return "";

  const normalized = normalizeAmountInput(value, currency, allowNegative);

  if (normalized === null) return value;

  const { decimal } = getAmountSeparators(currency);

  const isNegative = normalized.startsWith("-");
  const unsignedValue = isNegative ? normalized.slice(1) : normalized;

  if (!unsignedValue) return isNegative ? "-" : "";

  const [integerPart, decimalPart] = unsignedValue.split(".");

  const formattedInteger = integerPart
    ? new Intl.NumberFormat(getCurrencyLocale(currency), {
        maximumFractionDigits: 0,
        useGrouping: true,
      }).format(Number(integerPart))
    : "";

  const sign = isNegative ? "-" : "";

  if (unsignedValue.includes(".")) {
    return `${sign}${formattedInteger}${decimal}${decimalPart ?? ""}`;
  }

  return `${sign}${formattedInteger}`;
}

export function normalizeExchangeRateInput(
  value: string,
  currency: string,
): string | null {
  if (!value) return "";

  const { group, decimal } = getAmountSeparators(currency);

  let normalized = value.split(group).join("");

  if (decimal !== ".") {
    normalized = normalized.split(decimal).join(".");
  }

  if (!/^\d*\.?\d*$/.test(normalized)) {
    return null;
  }

  const decimalPart = normalized.split(".")[1];

  if (decimalPart && decimalPart.length > 10) {
    return null;
  }

  return normalized;
}

export function formatExchangeRateInput(
  value: string,
  currency: string,
): string {
  if (!value) return "";

  const normalized = normalizeExchangeRateInput(value, currency);

  if (normalized === null) return value;

  const { decimal } = getAmountSeparators(currency);
  const [integerPart, decimalPart] = normalized.split(".");

  const formattedInteger = integerPart
    ? new Intl.NumberFormat(getCurrencyLocale(currency), {
        maximumFractionDigits: 0,
        useGrouping: true,
      }).format(Number(integerPart))
    : "";

  if (normalized.includes(".")) {
    return `${formattedInteger}${decimal}${decimalPart ?? ""}`;
  }

  return formattedInteger;
}
