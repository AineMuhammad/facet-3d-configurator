"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useBrowserValue } from "@/lib/hooks/use-browser-value";
import type { ModelInfo } from "./ProductModel";
import type { ViewerProps } from "./Viewer";

/** three.js and R3F are only downloaded once the viewer is about to be shown. */
const Viewer = dynamic(() => import("./Viewer"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center" aria-live="polite">
      <span className="spinner" aria-label="Loading 3D viewer" />
    </div>
  ),
});

class ViewerErrorBoundary extends Component<{ children: ReactNode; onRetry: () => void }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="absolute inset-0 grid place-items-center p-6 text-center">
        <div className="max-w-xs">
          <p className="font-semibold">The 3D model could not be loaded.</p>
          <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
          <button
            type="button"
            className="btn btn-secondary mt-4"
            onClick={() => {
              this.setState({ error: null });
              this.props.onRetry();
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
}

let webglSupport: boolean | undefined;
function supportsWebGL() {
  if (webglSupport === undefined) {
    try {
      webglSupport = Boolean(document.createElement("canvas").getContext("webgl2"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

/**
 * Lazy, resilient wrapper: mounts the canvas only when scrolled into view, shows progress
 * while the GLB streams in, and offers a retry if loading fails.
 */
export function ViewerShell(props: ViewerProps & { className?: string; eager?: boolean }) {
  const { className, eager = false, onModelLoaded, ...viewerProps } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(eager);
  const webgl = useBrowserValue(supportsWebGL, true);
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const onLoadedRef = useRef(onModelLoaded);
  useEffect(() => {
    onLoadedRef.current = onModelLoaded;
  });
  const handleLoaded = useCallback((info: ModelInfo) => {
    setLoaded(true);
    onLoadedRef.current?.(info);
  }, []);

  useEffect(() => {
    if (eager || !containerRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [eager]);

  return (
    <div ref={containerRef} className={`relative ${className ?? ""}`} data-testid="viewer" data-loaded={loaded}>
      {webgl === false ? (
        <div role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">
          Your browser does not support WebGL 2, so the 3D preview is unavailable. All options still work.
        </div>
      ) : (
        visible &&
        webgl && (
          <ViewerErrorBoundary
            onRetry={async () => {
              const { clearModelCache } = await import("./Viewer");
              clearModelCache(viewerProps.config.model.url);
              setAttempt((a) => a + 1);
            }}
          >
            <Viewer key={attempt} {...viewerProps} onModelLoaded={handleLoaded} />
          </ViewerErrorBoundary>
        )
      )}
    </div>
  );
}
