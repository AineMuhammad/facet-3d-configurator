/**
 * Android Scene Viewer intent. The GLB must be reachable over https by Google's viewer,
 * which is why the configured model is generated server-side (see /api/ar/[slug]).
 * https://developers.google.com/ar/develop/scene-viewer
 */
export function buildSceneViewerUrl(options: {
  glbUrl: string;
  title: string;
  fallbackUrl: string;
  placement?: "floor" | "wall";
}) {
  const params = new URLSearchParams({
    file: options.glbUrl,
    mode: "ar_preferred",
    title: options.title,
  });
  if (options.placement === "wall") params.set("enable_vertical_placement", "true");
  const fallback = encodeURIComponent(options.fallbackUrl);
  return `intent://arvr.google.com/scene-viewer/1.0?${params}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${fallback};end;`;
}

export type ArPlatform = "quick-look" | "scene-viewer" | "none";

/** Feature-detects the native AR viewer available on this device. */
export function detectArPlatform(): ArPlatform {
  if (typeof document === "undefined") return "none";
  const anchor = document.createElement("a");
  if (anchor.relList?.supports?.("ar")) return "quick-look";
  if (/android/i.test(navigator.userAgent) && !/firefox/i.test(navigator.userAgent)) return "scene-viewer";
  return "none";
}
