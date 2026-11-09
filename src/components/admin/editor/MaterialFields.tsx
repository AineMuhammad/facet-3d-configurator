"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import type { MaterialSpec } from "@/lib/config/schema";
import { uploadAsset, type StorageDriver } from "@/lib/storage/client-upload";
import { CheckboxField, ColorField, Field, SliderField } from "./fields";

const BUNDLED_TEXTURES = [
  { url: "/textures/oak.png", label: "Oak (colour)" },
  { url: "/textures/boucle-normal.png", label: "Bouclé (normal)" },
  { url: "/textures/knit-normal.png", label: "Knit (normal)" },
];

function TexturePicker({
  label,
  value,
  onChange,
  driver,
}: {
  label: string;
  value?: string;
  onChange: (url: string | undefined) => void;
  driver: StorageDriver;
}) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const options = value && !BUNDLED_TEXTURES.some((t) => t.url === value) ? [...BUNDLED_TEXTURES, { url: value, label: "Uploaded texture" }] : BUNDLED_TEXTURES;

  return (
    <Field label={label}>
      {(id) => (
        <div className="flex gap-2">
          <select id={id} className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
            <option value="">None</option>
            {options.map((t) => (
              <option key={t.url} value={t.url}>
                {t.label}
              </option>
            ))}
          </select>
          <label className={`btn btn-secondary shrink-0 cursor-pointer ${busy ? "opacity-50" : ""}`}>
            {busy ? "Uploading…" : "Upload"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setBusy(true);
                try {
                  onChange(await uploadAsset(file, driver));
                } catch (err) {
                  toast(err instanceof Error ? err.message : "Upload failed", "error");
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
        </div>
      )}
    </Field>
  );
}

/** PBR inputs for a material choice. Unset values fall back to glTF defaults. */
export function MaterialFields({ spec, onChange, driver }: { spec: MaterialSpec; onChange: (spec: MaterialSpec) => void; driver: StorageDriver }) {
  const set = <K extends keyof MaterialSpec>(key: K, value: MaterialSpec[K]) => {
    const next = { ...spec, [key]: value };
    if (value === undefined) delete next[key];
    onChange(next);
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <ColorField label="Base colour" value={spec.color ?? "#ffffff"} onChange={(v) => set("color", v)} />
      <SliderField label="Roughness" value={spec.roughness ?? 0.5} onChange={(v) => set("roughness", v)} />
      <SliderField label="Metalness" value={spec.metalness ?? 0} onChange={(v) => set("metalness", v)} />
      <SliderField label="Clearcoat" value={spec.clearcoat ?? 0} onChange={(v) => set("clearcoat", v || undefined)} />
      <SliderField label="Sheen (fabric)" value={spec.sheen ?? 0} onChange={(v) => set("sheen", v || undefined)} />
      <SliderField label="Opacity" value={spec.opacity ?? 1} onChange={(v) => set("opacity", v < 1 ? v : undefined)} />
      <TexturePicker label="Colour texture" value={spec.map} onChange={(v) => set("map", v)} driver={driver} />
      <TexturePicker label="Normal map" value={spec.normalMap} onChange={(v) => set("normalMap", v)} driver={driver} />
      {(spec.map || spec.normalMap) && (
        <SliderField label="Texture repeat" min={0.25} max={10} step={0.25} value={spec.textureRepeat ?? 1} onChange={(v) => set("textureRepeat", v)} />
      )}
      <div className="space-y-2 sm:col-span-2">
        <CheckboxField
          label="Glows (emissive)"
          checked={Boolean(spec.emissive)}
          onChange={(on) => {
            const next: MaterialSpec = { ...spec, emissive: spec.color ?? "#ffffff", emissiveIntensity: 2 };
            if (!on) {
              delete next.emissive;
              delete next.emissiveIntensity;
            }
            onChange(next);
          }}
        />
        {spec.emissive && (
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorField label="Glow colour" value={spec.emissive} onChange={(v) => set("emissive", v)} />
            <SliderField label="Glow strength" min={0} max={10} step={0.1} value={spec.emissiveIntensity ?? 1} onChange={(v) => set("emissiveIntensity", v)} />
          </div>
        )}
      </div>
    </div>
  );
}
