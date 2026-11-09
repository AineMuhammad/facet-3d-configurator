import { hexColorSchema, type ProductConfig, type ProductOption } from "./schema";

/**
 * A selection maps option ids to values:
 * - material / swap / color: a choice id
 * - color with allowCustom: a choice id or a custom "#rrggbb" color
 * - toggle: a boolean
 */
export type SelectionValue = string | boolean;
export type Selection = Record<string, SelectionValue>;

export function isCustomColor(value: SelectionValue): value is string {
  return typeof value === "string" && hexColorSchema.safeParse(value).success;
}

export function defaultValue(option: ProductOption): SelectionValue {
  return option.type === "toggle" ? option.default : option.defaultChoiceId;
}

export function defaultSelection(config: ProductConfig): Selection {
  return Object.fromEntries(config.options.map((o) => [o.id, defaultValue(o)]));
}

/** Returns the value if it is valid for the option, otherwise null. */
export function validateValue(option: ProductOption, value: unknown): SelectionValue | null {
  if (option.type === "toggle") return typeof value === "boolean" ? value : null;
  if (typeof value !== "string") return null;
  if (option.choices.some((c) => c.id === value)) return value;
  if (option.type === "color" && option.allowCustom) {
    const lower = value.toLowerCase();
    if (isCustomColor(lower)) return lower;
  }
  return null;
}

/** Builds a complete, valid selection from untrusted input, falling back to defaults. */
export function normalizeSelection(config: ProductConfig, input: Record<string, unknown> | null | undefined): Selection {
  const selection: Selection = {};
  for (const option of config.options) {
    const valid = input && Object.hasOwn(input, option.id) ? validateValue(option, input[option.id]) : null;
    selection[option.id] = valid ?? defaultValue(option);
  }
  return selection;
}

export type SetOptionResult = { ok: true; selection: Selection } | { ok: false; error: string };

export function setOption(config: ProductConfig, selection: Selection, optionId: string, value: unknown): SetOptionResult {
  const option = config.options.find((o) => o.id === optionId);
  if (!option) return { ok: false, error: `Unknown option "${optionId}"` };
  const valid = validateValue(option, value);
  if (valid === null) return { ok: false, error: `Invalid value for option "${optionId}"` };
  return { ok: true, selection: { ...selection, [optionId]: valid } };
}

export interface SelectionSummaryRow {
  optionId: string;
  optionLabel: string;
  valueLabel: string;
}

/** Human-readable "Option: Choice" rows, used for price lines, carts and order notes. */
export function describeSelection(config: ProductConfig, selection: Selection): SelectionSummaryRow[] {
  return config.options.map((option) => {
    const value = selection[option.id] ?? defaultValue(option);
    let valueLabel: string;
    if (option.type === "toggle") valueLabel = value === true ? "Yes" : "No";
    else if (isCustomColor(value) && option.type === "color") valueLabel = `Custom ${value}`;
    else valueLabel = option.choices.find((c) => c.id === value)?.label ?? String(value);
    return { optionId: option.id, optionLabel: option.label, valueLabel };
  });
}
