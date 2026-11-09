/**
 * HDRI lighting presets. Files live in /public/hdri (CC0, see CREDITS.md).
 * Add a preset by dropping a 1k .hdr file in /public/hdri and adding an entry here.
 */
export const ENVIRONMENT_PRESETS = [
  { id: "studio", label: "Studio", file: "/hdri/studio.hdr", intensity: 1 },
  { id: "warm-studio", label: "Warm studio", file: "/hdri/warm-studio.hdr", intensity: 1 },
  { id: "daylight", label: "Daylight", file: "/hdri/daylight.hdr", intensity: 0.9 },
  { id: "sunset", label: "Sunset", file: "/hdri/sunset.hdr", intensity: 0.8 },
] as const;

export type EnvironmentPresetId = (typeof ENVIRONMENT_PRESETS)[number]["id"];

export const ENVIRONMENT_IDS = ENVIRONMENT_PRESETS.map((p) => p.id) as [
  EnvironmentPresetId,
  ...EnvironmentPresetId[],
];

export function getEnvironmentPreset(id: string) {
  return ENVIRONMENT_PRESETS.find((p) => p.id === id) ?? ENVIRONMENT_PRESETS[0];
}
