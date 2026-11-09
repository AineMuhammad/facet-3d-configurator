"use client";

import { ENVIRONMENT_PRESETS, type EnvironmentPresetId } from "@/lib/config/environments";
import { CheckboxField, Field, MoneyField, TextField } from "./fields";
import type { PanelProps } from "./types";

const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "SEK", "CHF"];

export function DetailsPanel({ config, edit, issues }: PanelProps) {
  return (
    <div className="space-y-4">
      <TextField label="Name" value={config.name} onChange={(v) => edit((c) => void (c.name = v))} error={issues.get("name")} maxLength={80} testId="field-name" />
      <TextField
        label="URL slug"
        value={config.slug}
        onChange={(v) => edit((c) => void (c.slug = v.toLowerCase()))}
        error={issues.get("slug")}
        hint={`Public page: /p/${config.slug}. Changing it breaks existing links.`}
        maxLength={48}
      />
      <TextField label="Tagline" value={config.tagline ?? ""} onChange={(v) => edit((c) => void (c.tagline = v || undefined))} maxLength={120} />
      <TextField label="Description" multiline value={config.description ?? ""} onChange={(v) => edit((c) => void (c.description = v || undefined))} maxLength={2000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Currency">
          {(id) => (
            <select id={id} className="input" value={config.currency} onChange={(e) => edit((c) => void (c.currency = e.target.value))}>
              {CURRENCIES.map((code) => (
                <option key={code}>{code}</option>
              ))}
            </select>
          )}
        </Field>
        <MoneyField
          label="Base price"
          value={config.basePrice}
          currency={config.currency}
          allowNegative={false}
          onChange={(v) => edit((c) => void (c.basePrice = v))}
          testId="field-base-price"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Lighting">
          {(id) => (
            <select
              id={id}
              className="input"
              value={config.environment.preset}
              onChange={(e) => edit((c) => void (c.environment.preset = e.target.value as EnvironmentPresetId))}
            >
              {ENVIRONMENT_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Model scale" hint="Use if the model was authored in centimetres (0.01).">
          {(id) => (
            <input
              id={id}
              className="input"
              type="number"
              min={0.001}
              step="any"
              value={config.model.scale}
              onChange={(e) => Number(e.target.value) > 0 && edit((c) => void (c.model.scale = Number(e.target.value)))}
            />
          )}
        </Field>
      </div>
      <CheckboxField label="Show the HDRI as background" checked={config.environment.background} onChange={(v) => edit((c) => void (c.environment.background = v))} />
      <fieldset className="space-y-2">
        <legend className="field-label">Augmented reality</legend>
        <CheckboxField label="Offer “View in your room”" checked={config.ar.enabled} onChange={(v) => edit((c) => void (c.ar.enabled = v))} />
        <CheckboxField
          label="Place on a wall instead of the floor"
          checked={config.ar.placement === "wall"}
          onChange={(v) => edit((c) => void (c.ar.placement = v ? "wall" : "floor"))}
        />
      </fieldset>
      <p className="break-all text-xs text-muted">Model: {config.model.url}</p>
    </div>
  );
}
