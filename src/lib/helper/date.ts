import { PeriodFilter } from "@/types/transaction";

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day, 12);
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00`);

  return !Number.isNaN(date.getTime()) && toISODate(date) === value;
}

export function getPeriodRange(
  period: PeriodFilter,
  customStartDate: string,
  customEndDate: string,
) {
  const now = new Date();
  const today = toISODate(now);

  switch (period) {
    case "this_month":
      return {
        start: toISODate(new Date(now.getFullYear(), now.getMonth(), 1)),
        end: today,
      };

    case "last_month":
      return {
        start: toISODate(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        end: toISODate(new Date(now.getFullYear(), now.getMonth(), 0)),
      };

    case "last_3_months":
      return {
        start: toISODate(new Date(now.getFullYear(), now.getMonth() - 2, 1)),
        end: today,
      };

    case "this_year":
      return {
        start: `${now.getFullYear()}-01-01`,
        end: today,
      };

    case "custom":
      if (
        isValidDate(customStartDate) &&
        isValidDate(customEndDate) &&
        customStartDate <= customEndDate
      ) {
        return {
          start: customStartDate,
          end: customEndDate,
        };
      }

      return null;

    default:
      return null;
  }
}

export function formatShortDate(
  value: string,
  locale: string = "en-GB",
): string {
  if (!isValidDate(value)) return value.trim();

  return parseLocalDate(value).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year:
      parseLocalDate(value).getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}

export function formatMonth(date: Date, locale: string = "en-GB"): string {
  return date.toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
}

export function formatMonthLabel(
  value: string,
  locale: string = "en-GB",
): string {
  if (!/^\d{4}-\d{2}-01$/.test(value) || !isValidDate(value)) {
    return value;
  }

  const [year, month] = value.split("-").map(Number);

  return formatMonth(new Date(year, month - 1, 1), locale);
}

export function getBudgetMonth(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function getCurrentMonth(): string {
  const now = new Date();
  return toISODate(new Date(now.getFullYear(), now.getMonth(), 1));
}
