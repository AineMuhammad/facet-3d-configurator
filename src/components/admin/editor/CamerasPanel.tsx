"use client";

import { ArrowDownIcon, ArrowUpIcon, CameraIcon, EyeIcon, TrashIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/Toast";
import { uniqueId } from "@/lib/config/ids";
import { move, TextField } from "./fields";
import type { EditorContext } from "./types";

export function CamerasPanel({ config, edit, issues, viewerRef }: EditorContext) {
  const toast = useToast();

  const currentView = () => {
    const view = viewerRef.current?.getCameraView();
    if (!view) toast("The preview is still loading.", "error");
    return view;
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        Orbit the preview to a good angle, then save it. The first preset is the opening view; shoppers move between presets with a smooth
        transition.
      </p>
      <button
        type="button"
        className="btn btn-primary w-full"
        data-testid="add-camera"
        onClick={() => {
          const view = currentView();
          if (!view) return;
          edit((c) => {
            const label = `View ${c.cameraPresets.length + 1}`;
            c.cameraPresets.push({ id: uniqueId(label, c.cameraPresets.map((p) => p.id)), label, ...view });
          });
        }}
      >
        <CameraIcon /> Save current view as preset
      </button>
      {issues.get("cameraPresets") && <p className="text-xs text-danger">{issues.get("cameraPresets")}</p>}
      <ul className="space-y-3">
        {config.cameraPresets.map((preset, index) => (
          <li key={preset.id} className="card space-y-3 p-4">
            <TextField
              label={index === 0 ? "Label (opening view)" : "Label"}
              value={preset.label}
              onChange={(v) => edit((c) => void (c.cameraPresets[index].label = v))}
              error={issues.get(`cameraPresets.${index}.label`)}
              maxLength={60}
            />
            <p className="text-xs text-muted">
              Position {preset.position.join(", ")} · looking at {preset.target.join(", ")}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => viewerRef.current?.setCameraPreset(preset.id)}>
                <EyeIcon /> Go to
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  const view = currentView();
                  if (view) edit((c) => void Object.assign(c.cameraPresets[index], view));
                }}
              >
                Update from view
              </button>
              <button type="button" className="btn btn-ghost btn-icon" aria-label="Move preset up" onClick={() => edit((c) => move(c.cameraPresets, index, -1))}>
                <ArrowUpIcon />
              </button>
              <button type="button" className="btn btn-ghost btn-icon" aria-label="Move preset down" onClick={() => edit((c) => move(c.cameraPresets, index, 1))}>
                <ArrowDownIcon />
              </button>
              <button
                type="button"
                className="btn btn-danger btn-icon"
                aria-label={`Delete preset ${preset.label}`}
                disabled={config.cameraPresets.length <= 1}
                onClick={() =>
                  edit((c) => {
                    c.cameraPresets.splice(index, 1);
                    c.hotspots.forEach((h) => h.cameraPresetId === preset.id && delete h.cameraPresetId);
                  })
                }
              >
                <TrashIcon />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
