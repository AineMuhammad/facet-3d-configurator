"use client";

import { ENVIRONMENT_PRESETS } from "@/lib/config/environments";
import type { CameraPreset } from "@/lib/config/schema";
import { CameraIcon, ChevronIcon, PinIcon, SunIcon } from "@/components/ui/icons";

interface Props {
  presets: CameraPreset[];
  activePresetId: string | null;
  onPreset: (id: string) => void;
  environmentId: string;
  onEnvironment: (id: string) => void;
  hasHotspots: boolean;
  showHotspots: boolean;
  onToggleHotspots: () => void;
  onScreenshot: () => void;
}

const glass = "glass rounded-full";
const chip = `${glass} inline-flex min-h-9 items-center gap-1.5 px-3.5 text-xs font-medium text-foreground transition hover:bg-white/90`;

export function ViewerToolbar(props: Props) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3">
        <div className={`${glass} pointer-events-auto flex max-w-full gap-0.5 overflow-x-auto p-1 [scrollbar-width:none]`} role="group" aria-label="Camera views">
          {props.presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`inline-flex min-h-8 shrink-0 items-center rounded-full px-3 text-xs font-medium transition ${
                props.activePresetId === preset.id ? "bg-foreground text-background shadow-sm" : "text-muted hover:bg-black/5 hover:text-foreground"
              }`}
              aria-pressed={props.activePresetId === preset.id}
              onClick={() => props.onPreset(preset.id)}
              data-testid={`camera-${preset.id}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-3">
        <label className={`${chip} pointer-events-auto relative cursor-pointer pr-2.5 focus-within:outline-2 focus-within:outline-ring`}>
          <SunIcon width={14} height={14} className="text-muted" />
          <span className="sr-only">Lighting environment</span>
          <select
            className="cursor-pointer appearance-none bg-transparent pr-1 outline-none"
            value={props.environmentId}
            onChange={(e) => props.onEnvironment(e.target.value)}
            data-testid="environment-select"
          >
            {ENVIRONMENT_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} lighting
              </option>
            ))}
          </select>
          <ChevronIcon width={12} height={12} className="pointer-events-none rotate-90 text-muted" />
        </label>
        <div className="pointer-events-auto flex gap-1.5">
          {props.hasHotspots && (
            <button type="button" className={chip} aria-pressed={props.showHotspots} onClick={props.onToggleHotspots}>
              <PinIcon width={14} height={14} /> {props.showHotspots ? "Hide" : "Show"} details
            </button>
          )}
          <button type="button" className={chip} onClick={props.onScreenshot} data-testid="screenshot-button">
            <CameraIcon width={14} height={14} /> Screenshot
          </button>
        </div>
      </div>
    </>
  );
}
