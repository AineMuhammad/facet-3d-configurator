"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { resolveAppearance } from "@/lib/config/appearance";
import type { ProductConfig } from "@/lib/config/schema";
import type { Selection, SelectionValue } from "@/lib/config/selection";
import { SHARE_PARAM } from "@/lib/config/url-state";
import { buildConfigurationPayload, type ConfigurationPayload } from "@/lib/embed/protocol";
import { Dialog } from "@/components/ui/Dialog";
import { CartIcon, CheckIcon, LinkIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/Toast";
import { useOrigin } from "@/lib/hooks/use-browser-value";
import type { ViewerHandle } from "@/components/viewer/Viewer";
import { ViewerShell } from "@/components/viewer/ViewerShell";
import { ArButton } from "./ArButton";
import { OptionGroup } from "./OptionGroup";
import { PriceSummary } from "./PriceSummary";
import { useEmbedBridge } from "./useEmbedBridge";
import { ViewerToolbar } from "./ViewerToolbar";

export interface ConfiguratorProps {
  config: ProductConfig;
  initialSelection: Selection;
  mode: "page" | "embed";
  /** Embed only: "minimal" renders just the viewer so the host can build its own controls. */
  ui?: "full" | "minimal";
  showCart?: boolean;
  allowedOrigins?: string[];
}

export function Configurator({
  config,
  initialSelection,
  mode,
  ui = "full",
  showCart = true,
  allowedOrigins = ["*"],
}: ConfiguratorProps) {
  const [selection, setSelection] = useState(initialSelection);
  const [environmentId, setEnvironmentId] = useState<string>(config.environment.preset);
  const [showHotspots, setShowHotspots] = useState(true);
  const [activePreset, setActivePreset] = useState<string | null>(config.cameraPresets[0]?.id ?? null);
  const [cartOpen, setCartOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const viewerRef = useRef<ViewerHandle>(null);
  const toast = useToast();
  const origin = useOrigin();
  const shareBase = `${origin || "http://localhost"}/p/${config.slug}`;

  const appearance = useMemo(() => resolveAppearance(config, selection), [config, selection]);
  const payload: ConfigurationPayload = useMemo(
    () => buildConfigurationPayload(config, selection, shareBase),
    [config, selection, shareBase],
  );

  const { emitAddToCart } = useEmbedBridge({
    // Wait for hydration so the first "ready" event already carries the real share URL.
    enabled: mode === "embed" && origin !== "",
    config,
    selection,
    payload,
    allowedOrigins,
    viewerRef,
    setSelection,
  });

  // Keep the address bar shareable on the standalone page without adding history entries.
  useEffect(() => {
    if (mode !== "page") return;
    const url = new URL(window.location.href);
    url.searchParams.set(SHARE_PARAM, payload.code);
    window.history.replaceState(window.history.state, "", url);
  }, [mode, payload.code]);

  const change = (optionId: string, value: SelectionValue) => {
    setSelection((s) => ({ ...s, [optionId]: value }));
    setAdded(false);
  };

  const goToPreset = (id: string) => {
    if (viewerRef.current?.setCameraPreset(id)) setActivePreset(id);
  };

  const screenshot = async () => {
    try {
      const blob = await viewerRef.current?.captureScreenshot();
      if (!blob) throw new Error("not ready");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${config.slug}-${payload.code.slice(0, 40) || "default"}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("Screenshot saved", "success");
    } catch {
      toast("The viewer is still loading. Try again in a moment.", "error");
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(payload.shareUrl);
      toast("Link copied to clipboard", "success");
    } catch {
      window.prompt("Copy this link", payload.shareUrl);
    }
  };

  const addToCart = () => {
    if (mode === "embed") {
      emitAddToCart();
      setAdded(true);
    } else {
      setCartOpen(true);
    }
  };

  const viewer = (
    <div className={`stage relative h-full overflow-hidden ${mode === "page" ? "min-h-[22rem]" : ""}`}>
      <ViewerShell
        className="h-full"
        eager={mode === "page"}
        config={config}
        appearance={appearance}
        environmentId={environmentId}
        background={config.environment.background}
        showHotspots={showHotspots}
        handleRef={viewerRef}
      />
      <ViewerToolbar
        presets={config.cameraPresets}
        activePresetId={activePreset}
        onPreset={goToPreset}
        environmentId={environmentId}
        onEnvironment={setEnvironmentId}
        hasHotspots={config.hotspots.length > 0}
        showHotspots={showHotspots}
        onToggleHotspots={() => setShowHotspots((v) => !v)}
        onScreenshot={screenshot}
      />
    </div>
  );

  if (mode === "embed" && ui === "minimal") return <div className="h-dvh">{viewer}</div>;

  const panel = (
    <aside
      className={`flex min-h-0 flex-col bg-surface ${mode === "embed" ? "border-t border-border sm:border-l sm:border-t-0" : "lg:border-l lg:border-border"}`}
      aria-label="Product options"
    >
      <div className={`flex-1 overflow-y-auto ${mode === "embed" ? "space-y-5 p-5" : "space-y-7 p-5 sm:p-7"}`}>
        <header className={mode === "embed" ? "" : "border-b border-border pb-6"}>
          {mode === "page" && (
            <p className="mb-2 flex items-center gap-2 text-xs font-medium text-muted">
              <span className="badge bg-accent-soft text-accent">Configure</span>
              Built to order
            </p>
          )}
          <h1 className={`${mode === "embed" ? "text-lg" : "text-2xl sm:text-[1.75rem]"} font-semibold tracking-tight`}>{config.name}</h1>
          {config.tagline && <p className="mt-1.5 text-sm leading-relaxed text-muted">{config.tagline}</p>}
        </header>
        {config.options.length === 0 ? (
          <p className="rounded-ui border border-dashed border-border p-4 text-sm text-muted">
            This product has no configurable options yet.
          </p>
        ) : (
          config.options.map((option) => (
            <OptionGroup
              key={option.id}
              option={option}
              value={selection[option.id]}
              currency={config.currency}
              onChange={(value) => change(option.id, value)}
            />
          ))
        )}
        {mode === "page" && config.description && (
          <p className="rounded-card bg-surface-muted/70 p-4 text-sm leading-relaxed text-muted">{config.description}</p>
        )}
      </div>
      <div
        className={`space-y-3 border-t border-border bg-surface/90 p-5 backdrop-blur-xl ${mode === "page" ? "sm:px-7 max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-lg:shadow-[0_-8px_24px_-12px_rgb(13_13_18/0.15)]" : ""}`}
      >
        <PriceSummary price={payload.price} compact={mode === "embed"} />
        <div className="flex flex-wrap gap-2">
          {showCart && (
            <button type="button" className="btn btn-primary h-11 flex-1" onClick={addToCart} data-testid="add-to-cart">
              {added ? <CheckIcon /> : <CartIcon />} {added ? "Added to cart" : "Add to cart"}
            </button>
          )}
          <button type="button" className="btn btn-secondary h-11" onClick={share} data-testid="share-button">
            <LinkIcon /> Share
          </button>
          {config.ar.enabled && (
            <ArButton
              viewerRef={viewerRef}
              productName={config.name}
              slug={config.slug}
              code={payload.code}
              shareUrl={payload.shareUrl}
              placement={config.ar.placement}
            />
          )}
        </div>
      </div>
    </aside>
  );

  return (
    <div
      className={
        mode === "embed"
          ? "grid h-dvh grid-rows-[minmax(14rem,45%)_minmax(0,1fr)] sm:grid-cols-[1fr_minmax(17rem,21rem)] sm:grid-rows-1"
          : "grid lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[1fr_28rem]"
      }
    >
      <div className={mode === "page" ? "h-[58vh] lg:h-full lg:p-3 lg:pr-0" : "min-h-0"}>
        {mode === "page" ? <div className="h-full overflow-hidden lg:rounded-[1.25rem] lg:border lg:border-border">{viewer}</div> : viewer}
      </div>
      {panel}
      <Dialog
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title="Your configuration"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={share}>
              <LinkIcon /> Copy link
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setCartOpen(false)}>
              Done
            </button>
          </>
        }
      >
        <ul className="space-y-1 text-sm" data-testid="cart-summary">
          {payload.summary.map((row) => (
            <li key={row.optionId} className="flex justify-between gap-4 py-1">
              <span className="text-muted">{row.optionLabel}</span>
              <span>{row.valueLabel}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-border pt-3">
          <PriceSummary price={payload.price} compact />
        </div>
        <p className="mt-4 rounded-ui bg-surface-muted p-3 text-xs leading-relaxed text-muted">
          This standalone page is not connected to a checkout. Embed the configurator in your store and handle the{" "}
          <code>addToCart</code> event, or replace this dialog in <code>src/components/configurator/Configurator.tsx</code>.
          Configuration code: <code className="break-all">{payload.code}</code>
        </p>
      </Dialog>
    </div>
  );
}
