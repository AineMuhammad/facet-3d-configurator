"use client";

import { type ReactNode, useId, useState } from "react";
import { toMajorUnits, toMinorUnits } from "@/lib/config/price";
import type { Part } from "@/lib/config/schema";

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children(id)}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  error,
  multiline,
  maxLength,
  testId,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  multiline?: boolean;
  maxLength?: number;
  testId?: string;
}) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(id) =>
        multiline ? (
          <textarea id={id} className="input min-h-24" value={value} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} data-testid={testId} />
        ) : (
          <input
            id={id}
            className="input"
            value={value}
            maxLength={maxLength}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={Boolean(error)}
            data-testid={testId}
          />
        )
      }
    </Field>
  );
}

/** Edits an integer minor-unit amount as a decimal major-unit string. */
export function MoneyField({
  label,
  value,
  currency,
  onChange,
  allowNegative = true,
  testId,
}: {
  label: string;
  value: number;
  currency: string;
  onChange: (minor: number) => void;
  allowNegative?: boolean;
  testId?: string;
}) {
  const [text, setText] = useState(String(toMajorUnits(value, currency)));
  const [synced, setSynced] = useState({ value, currency });
  // Resync the text only when the stored amount changes from outside this input.
  if (synced.value !== value || synced.currency !== currency) {
    setSynced({ value, currency });
    if (toMinorUnits(Number(text), currency) !== value) setText(String(toMajorUnits(value, currency)));
  }
  return (
    <Field label={`${label} (${currency})`}>
      {(id) => (
        <input
          id={id}
          className="input"
          inputMode="decimal"
          value={text}
          data-testid={testId}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value.trim() !== "" && Number.isFinite(n) && (allowNegative || n >= 0)) onChange(toMinorUnits(n, currency));
          }}
        />
      )}
    </Field>
  );
}

export function SliderField({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Field label={`${label}: ${value.toFixed(2)}`}>
      {(id) => (
        <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
      )}
    </Field>
  );
}

export function ColorField({ label, value, onChange, testId }: { label: string; value: string; onChange: (hex: string) => void; testId?: string }) {
  return (
    <Field label={label}>
      {(id) => (
        <div className="flex items-center gap-2">
          <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value.toLowerCase())} className="h-10 w-12 cursor-pointer rounded border border-border bg-surface" data-testid={testId} />
          <code className="text-xs text-muted">{value}</code>
        </div>
      )}
    </Field>
  );
}

export function CheckboxField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--accent)]" />
      {label}
    </label>
  );
}

export function PartPicker({ legend, parts, value, onChange }: { legend: string; parts: Part[]; value: string[]; onChange: (ids: string[]) => void }) {
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      {parts.length === 0 ? (
        <p className="text-xs text-muted">Create parts in the Parts tab first.</p>
      ) : (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {parts.map((part) => (
            <CheckboxField
              key={part.id}
              label={part.label}
              checked={value.includes(part.id)}
              onChange={(on) => onChange(on ? [...value, part.id] : value.filter((id) => id !== part.id))}
            />
          ))}
        </div>
      )}
    </fieldset>
  );
}

export function move<T>(list: T[], index: number, delta: number) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
}
