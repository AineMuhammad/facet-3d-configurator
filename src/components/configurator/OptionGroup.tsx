"use client";

import { useId } from "react";
import { formatDelta } from "@/lib/config/price";
import type { ProductOption } from "@/lib/config/schema";
import { isCustomColor, type SelectionValue } from "@/lib/config/selection";
import { CheckIcon } from "@/components/ui/icons";

interface Props {
  option: ProductOption;
  value: SelectionValue;
  currency: string;
  onChange: (value: SelectionValue) => void;
}

function Swatch({ color }: { color: string }) {
  return <span
      className="block size-full rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1),inset_0_2px_4px_rgb(255_255_255/0.25)]"
      style={{ background: color }}
    />;
}

function selectedLabel(option: ProductOption, value: SelectionValue) {
  if (option.type === "toggle") return null;
  if (option.type === "color" && isCustomColor(value)) return `Custom ${value}`;
  return option.choices.find((c) => c.id === value)?.label;
}

/** Swatch radios for material and colour options. Native inputs give arrow-key navigation. */
function SwatchChoices({ option, value, currency, onChange }: Props) {
  const name = useId();
  if (option.type !== "material" && option.type !== "color") return null;
  const choices = option.choices.map((c) => ({
    id: c.id,
    label: c.label,
    price: c.price,
    color: "color" in c ? c.color : (c.swatch ?? c.material.color ?? "#cccccc"),
  }));

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {choices.map((choice) => (
        <label key={choice.id} className="relative cursor-pointer" title={`${choice.label} · ${formatDelta(choice.price, currency)}`}>
          <input
            type="radio"
            name={name}
            value={choice.id}
            checked={value === choice.id}
            onChange={() => onChange(choice.id)}
            className="peer sr-only"
            data-testid={`choice-${option.id}-${choice.id}`}
          />
          <span className="block size-11 rounded-full p-[3px] ring-1 ring-transparent transition duration-200 hover:ring-border-strong peer-checked:ring-2 peer-checked:ring-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
            <Swatch color={choice.color} />
          </span>
          <span className="sr-only">
            {choice.label}, {formatDelta(choice.price, currency)}
          </span>
        </label>
      ))}
      {option.type === "color" && option.allowCustom && (
        <label className="relative flex cursor-pointer items-center gap-2 text-sm text-muted">
          <span
            className={`relative block size-11 overflow-hidden rounded-full p-[3px] transition ${isCustomColor(value) ? "ring-2 ring-accent" : "ring-1 ring-transparent hover:ring-border-strong"}`}
            style={{ background: "conic-gradient(#f43f5e, #f59e0b, #84cc16, #06b6d4, #6366f1, #d946ef, #f43f5e)" }}
          >
            {isCustomColor(value) && <Swatch color={value} />}
            <input
              type="color"
              value={isCustomColor(value) ? value : "#888888"}
              onChange={(e) => onChange(e.target.value.toLowerCase())}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
              aria-label={`Custom ${option.label.toLowerCase()}, ${formatDelta(option.customPrice, currency)}`}
              data-testid={`custom-color-${option.id}`}
            />
          </span>
          <span aria-hidden>Custom</span>
        </label>
      )}
    </div>
  );
}

function SwapChoices({ option, value, currency, onChange }: Props) {
  const name = useId();
  if (option.type !== "swap") return null;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {option.choices.map((choice) => (
        <label key={choice.id} className="relative cursor-pointer">
          <input
            type="radio"
            name={name}
            value={choice.id}
            checked={value === choice.id}
            onChange={() => onChange(choice.id)}
            className="peer sr-only"
            data-testid={`choice-${option.id}-${choice.id}`}
          />
          <span className="flex h-full flex-col rounded-xl border border-border bg-surface py-3 pl-3.5 pr-7 text-sm shadow-card transition duration-200 hover:border-border-strong peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:shadow-[0_0_0_1px_var(--accent)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
            <span className="font-medium">{choice.label}</span>
            <span className="mt-0.5 text-xs text-muted">{formatDelta(choice.price, currency)}</span>
          </span>
          <span className="absolute right-2.5 top-2.5 hidden size-4 place-items-center rounded-full bg-accent text-accent-foreground peer-checked:grid" aria-hidden>
            <CheckIcon width={10} height={10} strokeWidth={3} />
          </span>
        </label>
      ))}
    </div>
  );
}

function ToggleChoice({ option, value, currency, onChange }: Props) {
  if (option.type !== "toggle") return null;
  const on = value === true;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      data-testid={`toggle-${option.id}`}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-surface px-4 py-3 text-left text-sm shadow-card transition duration-200 hover:border-border-strong ${on ? "border-accent/50 bg-accent-soft" : "border-border"}`}
    >
      <span>
        <span className="font-medium">{option.label}</span>
        {option.description && <span className="mt-0.5 block text-xs text-muted">{option.description}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-3">
        <span className="text-xs font-medium text-muted tabular-nums">{formatDelta(option.price, currency)}</span>
        <span className={`relative h-6 w-11 rounded-full transition ${on ? "bg-accent" : "bg-border-strong"}`}>
          <span className={`absolute top-0.5 grid size-5 place-items-center rounded-full bg-white shadow transition-all ${on ? "left-5.5" : "left-0.5"}`}>
            {on && <CheckIcon width={12} height={12} className="text-accent" />}
          </span>
        </span>
      </span>
    </button>
  );
}

export function OptionGroup(props: Props) {
  const { option, value } = props;
  if (option.type === "toggle") return <ToggleChoice {...props} />;
  const label = selectedLabel(option, value);
  return (
    <fieldset>
      <legend className="mb-3 flex w-full items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold tracking-tight">{option.label}</span>
        {label && (
          <span className="truncate text-[0.8125rem] text-muted" data-testid={`selected-${option.id}`}>
            {label}
          </span>
        )}
      </legend>
      {option.description && <p className="-mt-1 mb-2 text-sm text-muted">{option.description}</p>}
      {option.type === "swap" ? <SwapChoices {...props} /> : <SwatchChoices {...props} />}
    </fieldset>
  );
}
