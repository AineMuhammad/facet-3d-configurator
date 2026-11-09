"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { resolveAppearance } from "@/lib/config/appearance";
import { formatMoney, calculatePrice } from "@/lib/config/price";
import type { ProductConfig } from "@/lib/config/schema";
import { defaultSelection } from "@/lib/config/selection";
import { encodeSelection } from "@/lib/config/url-state";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { ViewerHandle } from "@/components/viewer/Viewer";
import { ViewerShell } from "@/components/viewer/ViewerShell";

/** A live, lightweight preview of one product: the colour swatches below the model really recolour it. */
export function HeroShowcase({ config }: { config: ProductConfig }) {
  const [selection, setSelection] = useState(() => defaultSelection(config));
  const viewerRef = useRef<ViewerHandle>(null);
  const appearance = useMemo(() => resolveAppearance(config, selection), [config, selection]);
  const price = useMemo(() => calculatePrice(config, selection), [config, selection]);
  const colorOption = config.options.find((o) => o.type === "color");

  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-accent/15 blur-3xl" />
      <div className="stage relative aspect-[4/3.4] overflow-hidden rounded-[1.75rem] border border-border shadow-pop">
        <ViewerShell
          className="h-full"
          config={config}
          appearance={appearance}
          environmentId={config.environment.preset}
          background={false}
          showHotspots={false}
          handleRef={viewerRef}
        />
        <div className="glass pointer-events-none absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl p-2.5 pl-4 sm:inset-x-4 sm:bottom-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{config.name}</p>
            <p className="text-xs text-muted tabular-nums">{formatMoney(price.total, price.currency)}</p>
          </div>
          {colorOption?.type === "color" && (
            <div className="pointer-events-auto flex items-center gap-1.5" role="group" aria-label={`Try a ${colorOption.label.toLowerCase()}`}>
              {colorOption.choices.slice(0, 5).map((choice) => {
                const active = selection[colorOption.id] === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    aria-label={choice.label}
                    aria-pressed={active}
                    title={choice.label}
                    onClick={() => setSelection((s) => ({ ...s, [colorOption.id]: choice.id }))}
                    className={`size-7 rounded-full border border-black/10 transition hover:scale-110 ${active ? "ring-2 ring-accent ring-offset-2 ring-offset-white" : ""}`}
                    style={{ background: choice.color }}
                  />
                );
              })}
            </div>
          )}
          <Link
            href={`/p/${config.slug}?c=${encodeSelection(config, selection)}`}
            className="btn btn-dark btn-icon pointer-events-auto size-9 shrink-0"
            aria-label={`Open ${config.name} in the configurator`}
          >
            <ArrowRightIcon />
          </Link>
        </div>
      </div>
    </div>
  );
}
