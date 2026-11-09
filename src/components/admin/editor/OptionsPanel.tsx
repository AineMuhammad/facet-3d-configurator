"use client";

import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, EyeIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { uniqueId } from "@/lib/config/ids";
import type { MaterialSpec, ProductConfig, ProductOption } from "@/lib/config/schema";
import { CheckboxField, ColorField, MoneyField, move, PartPicker, TextField } from "./fields";
import { MaterialFields } from "./MaterialFields";
import type { EditorContext } from "./types";

type OptionType = ProductOption["type"];

/** The union of every choice shape, so one editor can mutate any option's choices. */
interface AnyChoice {
  id: string;
  label: string;
  price: number;
  color?: string;
  material?: MaterialSpec;
  swatch?: string;
  partIds?: string[];
}

const TYPE_LABELS: Record<OptionType, string> = {
  material: "Material (PBR surface)",
  color: "Colour swatches",
  swap: "Part swap (A/B/C)",
  toggle: "Add-on toggle",
};

function newOption(type: OptionType, config: ProductConfig): ProductOption {
  const label = { material: "Material", color: "Colour", swap: "Style", toggle: "Add-on" }[type];
  const id = uniqueId(label, config.options.map((o) => o.id));
  switch (type) {
    case "material":
      return { id, type, label, partIds: [], defaultChoiceId: "standard", choices: [{ id: "standard", label: "Standard", price: 0, material: { roughness: 0.5 } }] };
    case "color":
      return {
        id,
        type,
        label,
        partIds: [],
        defaultChoiceId: "white",
        allowCustom: false,
        customPrice: 0,
        choices: [
          { id: "white", label: "White", price: 0, color: "#f4f4f2" },
          { id: "black", label: "Black", price: 0, color: "#1d1d1f" },
        ],
      };
    case "swap":
      return {
        id,
        type,
        label,
        defaultChoiceId: "a",
        choices: [
          { id: "a", label: "Option A", price: 0, partIds: [] },
          { id: "b", label: "Option B", price: 0, partIds: [] },
        ],
      };
    case "toggle":
      return { id, type, label, partIds: [], price: 0, default: false };
  }
}

function ChoiceRows({ option, index, ctx }: { option: Exclude<ProductOption, { type: "toggle" }>; index: number; ctx: EditorContext }) {
  const { config, edit, issues, preview, setPreview, storageDriver } = ctx;
  const base = `options.${index}`;
  const editChoices = (mutate: (choices: AnyChoice[]) => void) =>
    edit((c) => {
      const o = c.options[index];
      if (o.type !== "toggle") mutate(o.choices as AnyChoice[]);
    });

  const addChoice = () =>
    edit((c) => {
      const o = c.options[index];
      if (o.type === "toggle") return;
      const id = uniqueId(`Choice ${o.choices.length + 1}`, o.choices.map((ch) => ch.id));
      const label = `Choice ${o.choices.length + 1}`;
      if (o.type === "material") o.choices.push({ id, label, price: 0, material: { roughness: 0.5 } });
      if (o.type === "color") o.choices.push({ id, label, price: 0, color: "#888888" });
      if (o.type === "swap") o.choices.push({ id, label, price: 0, partIds: [] });
    });

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold">Choices</h4>
      {option.choices.map((choice, ci) => {
        const path = `${base}.choices.${ci}`;
        const isDefault = option.defaultChoiceId === choice.id;
        return (
          <div key={choice.id} className="space-y-3 rounded-ui border border-border p-3" data-testid={`choice-editor-${choice.id}`}>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Label"
                value={choice.label}
                onChange={(v) => editChoices((list) => void (list[ci].label = v))}
                error={issues.get(`${path}.label`)}
                maxLength={60}
              />
              <MoneyField
                label="Price change"
                value={choice.price}
                currency={config.currency}
                onChange={(v) => editChoices((list) => void (list[ci].price = v))}
              />
            </div>
            {option.type === "color" && "color" in choice && (
              <ColorField label="Colour" value={choice.color} onChange={(v) => editChoices((list) => void (list[ci].color = v))} />
            )}
            {option.type === "material" && "material" in choice && (
              <MaterialFields
                spec={choice.material}
                driver={storageDriver}
                onChange={(spec) =>
                  editChoices((list) => {
                    list[ci].material = spec;
                    list[ci].swatch = spec.color;
                  })
                }
              />
            )}
            {option.type === "swap" && "partIds" in choice && (
              <>
                <PartPicker
                  legend="Parts shown for this choice"
                  parts={config.parts}
                  value={choice.partIds}
                  onChange={(ids) => editChoices((list) => void (list[ci].partIds = ids))}
                />
                {issues.get(`${path}.partIds`) && <p className="text-xs text-danger">{issues.get(`${path}.partIds`)}</p>}
              </>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="mr-auto flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={`default-${option.id}`}
                  checked={isDefault}
                  onChange={() => edit((c) => void ((c.options[index] as { defaultChoiceId: string }).defaultChoiceId = choice.id))}
                  className="size-4 accent-[var(--accent)]"
                />
                Default
              </label>
              <button
                type="button"
                className={`btn btn-ghost ${preview[option.id] === choice.id ? "bg-surface-muted" : ""}`}
                onClick={() => setPreview(option.id, choice.id)}
                aria-pressed={preview[option.id] === choice.id}
              >
                <EyeIcon /> Preview
              </button>
              <button type="button" className="btn btn-ghost btn-icon" aria-label="Move choice up" onClick={() => editChoices((l) => move(l, ci, -1))}>
                <ArrowUpIcon />
              </button>
              <button type="button" className="btn btn-ghost btn-icon" aria-label="Move choice down" onClick={() => editChoices((l) => move(l, ci, 1))}>
                <ArrowDownIcon />
              </button>
              <button
                type="button"
                className="btn btn-danger btn-icon"
                aria-label={`Delete choice ${choice.label}`}
                disabled={option.choices.length <= 1}
                onClick={() => editChoices((l) => void l.splice(ci, 1))}
              >
                <TrashIcon />
              </button>
            </div>
          </div>
        );
      })}
      {issues.get(`${base}.defaultChoiceId`) && <p className="text-xs text-danger">{issues.get(`${base}.defaultChoiceId`)}</p>}
      {issues.get(`${base}.choices`) && <p className="text-xs text-danger">{issues.get(`${base}.choices`)}</p>}
      <button type="button" className="btn btn-secondary" onClick={addChoice}>
        <PlusIcon /> Add choice
      </button>
    </div>
  );
}

function OptionCard({ option, index, ctx }: { option: ProductOption; index: number; ctx: EditorContext }) {
  const { config, edit, issues } = ctx;
  const [open, setOpen] = useState(true);
  const base = `options.${index}`;

  return (
    <li className="card" data-testid={`option-${option.id}`}>
      <div className="flex items-center gap-2 border-b border-border px-4 py-2">
        <button type="button" className="mr-auto min-w-0 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className="block truncate font-medium">{option.label || "Untitled option"}</span>
          <span className="text-xs text-muted">{TYPE_LABELS[option.type]}</span>
        </button>
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Move option up" onClick={() => edit((c) => move(c.options, index, -1))}>
          <ArrowUpIcon />
        </button>
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Move option down" onClick={() => edit((c) => move(c.options, index, 1))}>
          <ArrowDownIcon />
        </button>
        <button type="button" className="btn btn-danger btn-icon" aria-label={`Delete option ${option.label}`} onClick={() => edit((c) => void c.options.splice(index, 1))}>
          <TrashIcon />
        </button>
      </div>
      {open && (
        <div className="space-y-4 p-4">
          <TextField
            label="Option label"
            value={option.label}
            onChange={(v) => edit((c) => void (c.options[index].label = v))}
            error={issues.get(`${base}.label`)}
            maxLength={60}
            testId={`option-label-${option.id}`}
          />
          {option.type !== "swap" && (
            <div>
              <PartPicker
                legend={option.type === "toggle" ? "Parts shown when enabled" : "Applies to parts"}
                parts={config.parts}
                value={option.partIds}
                onChange={(ids) => edit((c) => void ((c.options[index] as { partIds: string[] }).partIds = ids))}
              />
              {issues.get(`${base}.partIds`) && <p className="mt-1 text-xs text-danger">{issues.get(`${base}.partIds`)}</p>}
            </div>
          )}
          {option.type === "toggle" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <MoneyField
                label="Price when added"
                value={option.price}
                currency={config.currency}
                onChange={(v) => edit((c) => void ((c.options[index] as { price: number }).price = v))}
              />
              <div className="pt-7">
                <CheckboxField label="On by default" checked={option.default} onChange={(v) => edit((c) => void ((c.options[index] as { default: boolean }).default = v))} />
              </div>
            </div>
          ) : (
            <>
              {option.type === "color" && (
                <div className="grid items-end gap-3 sm:grid-cols-2">
                  <CheckboxField
                    label="Allow a custom colour picker"
                    checked={option.allowCustom}
                    onChange={(v) => edit((c) => void ((c.options[index] as { allowCustom: boolean }).allowCustom = v))}
                  />
                  {option.allowCustom && (
                    <MoneyField
                      label="Custom colour surcharge"
                      value={option.customPrice}
                      currency={config.currency}
                      onChange={(v) => edit((c) => void ((c.options[index] as { customPrice: number }).customPrice = v))}
                    />
                  )}
                </div>
              )}
              <ChoiceRows option={option} index={index} ctx={ctx} />
            </>
          )}
        </div>
      )}
    </li>
  );
}

export function OptionsPanel(ctx: EditorContext) {
  const [type, setType] = useState<OptionType>("color");
  const { config, edit } = ctx;

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-end gap-2 p-4">
        <label className="min-w-48 flex-1">
          <span className="field-label">New option type</span>
          <select className="input" value={type} onChange={(e) => setType(e.target.value as OptionType)} data-testid="new-option-type">
            {(Object.keys(TYPE_LABELS) as OptionType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn-primary" onClick={() => edit((c) => void c.options.push(newOption(type, c)))} data-testid="add-option">
          <PlusIcon /> Add option
        </button>
      </div>
      {config.options.length === 0 ? (
        <p className="rounded-ui border border-dashed border-border p-4 text-center text-sm text-muted">
          No options yet. Shoppers will see the product with its base price only.
        </p>
      ) : (
        <ul className="space-y-4">
          {config.options.map((option, index) => (
            <OptionCard key={option.id} option={option} index={index} ctx={ctx} />
          ))}
        </ul>
      )}
    </div>
  );
}
