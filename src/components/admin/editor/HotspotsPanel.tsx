"use client";

import { PinIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { uniqueId } from "@/lib/config/ids";
import { Field, TextField } from "./fields";
import type { EditorContext } from "./types";

export function HotspotsPanel({ config, edit, issues, placingHotspot, setPlacingHotspot }: EditorContext) {
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">Hotspots are numbered labels pinned to the model. Click “Place”, then click a point on the model.</p>
      <button
        type="button"
        className="btn btn-primary w-full"
        disabled={config.hotspots.length >= 20}
        onClick={() => {
          const id = uniqueId(`Detail ${config.hotspots.length + 1}`, config.hotspots.map((h) => h.id));
          const target = config.cameraPresets[0]?.target ?? [0, 0, 0];
          edit((c) => void c.hotspots.push({ id, label: `Detail ${c.hotspots.length + 1}`, position: [...target] }));
          setPlacingHotspot(id);
        }}
      >
        <PlusIcon /> Add hotspot
      </button>
      {config.hotspots.length === 0 ? (
        <p className="rounded-ui border border-dashed border-border p-4 text-center text-sm text-muted">No hotspots yet.</p>
      ) : (
        <ul className="space-y-3">
          {config.hotspots.map((hotspot, index) => (
            <li key={hotspot.id} className="card space-y-3 p-4">
              <TextField
                label={`${index + 1}. Label`}
                value={hotspot.label}
                onChange={(v) => edit((c) => void (c.hotspots[index].label = v))}
                error={issues.get(`hotspots.${index}.label`)}
                maxLength={60}
              />
              <TextField
                label="Description"
                value={hotspot.description ?? ""}
                onChange={(v) => edit((c) => void (c.hotspots[index].description = v || undefined))}
                maxLength={280}
              />
              <Field label="Camera view when opened">
                {(id) => (
                  <select
                    id={id}
                    className="input"
                    value={hotspot.cameraPresetId ?? ""}
                    onChange={(e) => edit((c) => void (c.hotspots[index].cameraPresetId = e.target.value || undefined))}
                  >
                    <option value="">Don’t move the camera</option>
                    {config.cameraPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`btn ${placingHotspot === hotspot.id ? "btn-primary" : "btn-secondary"}`}
                  aria-pressed={placingHotspot === hotspot.id}
                  onClick={() => setPlacingHotspot(placingHotspot === hotspot.id ? null : hotspot.id)}
                >
                  <PinIcon /> {placingHotspot === hotspot.id ? "Click the model…" : "Place"}
                </button>
                <button type="button" className="btn btn-danger btn-icon" aria-label={`Delete hotspot ${hotspot.label}`} onClick={() => edit((c) => void c.hotspots.splice(index, 1))}>
                  <TrashIcon />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
