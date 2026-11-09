import type { ProductConfig } from "./schema";
import { defaultValue, isCustomColor, type Selection } from "./selection";

export interface PriceLine {
  optionId: string;
  label: string;
  value: string;
  amount: number;
}

export interface PriceBreakdown {
  currency: string;
  base: number;
  lines: PriceLine[];
  total: number;
}

/** All amounts are integers in minor units. Toggles that are off produce no line. */
export function calculatePrice(config: ProductConfig, selection: Selection): PriceBreakdown {
  const lines: PriceLine[] = [];

  for (const option of config.options) {
    const value = selection[option.id] ?? defaultValue(option);

    if (option.type === "toggle") {
      if (value === true) lines.push({ optionId: option.id, label: option.label, value: "Added", amount: option.price });
      continue;
    }

    if (option.type === "color" && option.allowCustom && isCustomColor(value)) {
      lines.push({ optionId: option.id, label: option.label, value: `Custom ${value}`, amount: option.customPrice });
      continue;
    }

    const choices: { id: string; label: string; price: number }[] = option.choices;
    const choice = choices.find((c) => c.id === value) ?? choices.find((c) => c.id === option.defaultChoiceId);
    if (choice) lines.push({ optionId: option.id, label: option.label, value: choice.label, amount: choice.price });
  }

  const total = Math.max(0, config.basePrice + lines.reduce((sum, line) => sum + line.amount, 0));
  return { currency: config.currency, base: config.basePrice, lines, total };
}

function fractionDigits(currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function formatMoney(minor: number, currency: string, locale = "en-US") {
  const major = minor / 10 ** fractionDigits(currency);
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(major);
}

/** "+$40.00", "−$15.00" or "Included" for option rows. */
export function formatDelta(minor: number, currency: string, locale = "en-US") {
  if (minor === 0) return "Included";
  const sign = minor > 0 ? "+" : "−";
  return `${sign}${formatMoney(Math.abs(minor), currency, locale)}`;
}

/** Converts a human "12.50" amount into minor units for the admin price inputs. */
export function toMinorUnits(major: number, currency: string) {
  return Math.round(major * 10 ** fractionDigits(currency));
}

export function toMajorUnits(minor: number, currency: string) {
  return minor / 10 ** fractionDigits(currency);
}
