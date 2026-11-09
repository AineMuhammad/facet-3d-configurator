"use client";

import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { ProductConfig } from "@/lib/config/schema";
import { normalizeSelection, type Selection, setOption } from "@/lib/config/selection";
import {
  type ConfigurationPayload,
  type EmbedMessage,
  isOriginAllowed,
  MESSAGE_SOURCE,
  parseHostMessage,
  PROTOCOL_VERSION,
} from "@/lib/embed/protocol";
import type { ViewerHandle } from "@/components/viewer/Viewer";

type Outgoing = EmbedMessage extends infer M ? (M extends EmbedMessage ? Omit<M, "source" | "version"> : never) : never;

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** The canvas mounts lazily, so commands that need it wait briefly instead of failing. */
async function waitForViewer(ref: RefObject<ViewerHandle | null>, timeoutMs = 15000) {
  const started = Date.now();
  while (!ref.current && Date.now() - started < timeoutMs) await new Promise((r) => setTimeout(r, 100));
  return ref.current;
}

/**
 * Connects the configurator to a host page through postMessage when it runs inside an iframe.
 * Commands are only accepted from EMBED_ALLOWED_ORIGINS; events go to the parent's origin.
 */
export function useEmbedBridge(options: {
  enabled: boolean;
  config: ProductConfig;
  selection: Selection;
  payload: ConfigurationPayload;
  allowedOrigins: string[];
  viewerRef: RefObject<ViewerHandle | null>;
  setSelection: (selection: Selection) => void;
}) {
  const { enabled, config, selection, payload, allowedOrigins, viewerRef, setSelection } = options;
  const latest = useRef({ config, selection, payload });
  useLayoutEffect(() => {
    latest.current = { config, selection, payload };
  });
  const readySent = useRef(false);

  const parentOrigin = useCallback((): string | null => {
    let origin: string | null = null;
    try {
      origin = window.location.ancestorOrigins?.[0] ?? (document.referrer ? new URL(document.referrer).origin : null);
    } catch {
      origin = null;
    }
    if (origin && isOriginAllowed(origin, allowedOrigins)) return origin;
    return allowedOrigins.includes("*") ? "*" : null;
  }, [allowedOrigins]);

  const post = useCallback(
    (message: Outgoing, targetOrigin?: string) => {
      if (!enabled || window.parent === window) return;
      const target = targetOrigin ?? parentOrigin();
      if (!target) return;
      window.parent.postMessage({ source: MESSAGE_SOURCE, version: PROTOCOL_VERSION, ...message }, target);
    },
    [enabled, parentOrigin],
  );

  // "ready" once, then "change" for every subsequent selection.
  useEffect(() => {
    if (!enabled) return;
    post({ type: readySent.current ? "change" : "ready", configuration: payload });
    readySent.current = true;
  }, [enabled, payload, post]);

  useEffect(() => {
    if (!enabled) return;
    const onMessage = async (event: MessageEvent) => {
      if (event.source !== window.parent || !isOriginAllowed(event.origin, allowedOrigins)) return;
      const message = parseHostMessage(event.data);
      if (!message) return;
      const respond = (ok: boolean, data?: unknown, error?: string) => {
        if (message.requestId) post({ type: "response", requestId: message.requestId, ok, data, error }, event.origin);
      };
      const current = latest.current;

      switch (message.type) {
        case "getConfiguration":
          return respond(true, current.payload);
        case "setOption": {
          const result = setOption(current.config, current.selection, message.optionId, message.value);
          if (!result.ok) return respond(false, undefined, result.error);
          setSelection(result.selection);
          return respond(true, result.selection);
        }
        case "setConfiguration": {
          const next = normalizeSelection(current.config, { ...current.selection, ...message.selection });
          setSelection(next);
          return respond(true, next);
        }
        case "setCameraPreset": {
          if (!current.config.cameraPresets.some((p) => p.id === message.presetId)) {
            return respond(false, undefined, `Unknown camera preset "${message.presetId}"`);
          }
          const viewer = await waitForViewer(viewerRef);
          if (!viewer) return respond(false, undefined, "Viewer is not ready");
          viewer.setCameraPreset(message.presetId);
          return respond(true);
        }
        case "captureScreenshot": {
          try {
            const blob = await (await waitForViewer(viewerRef))?.captureScreenshot();
            if (!blob) return respond(false, undefined, "Viewer is not ready");
            return respond(true, await blobToDataUrl(blob));
          } catch (err) {
            return respond(false, undefined, err instanceof Error ? err.message : "Screenshot failed");
          }
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [enabled, allowedOrigins, post, setSelection, viewerRef]);

  return {
    emitAddToCart: () => post({ type: "addToCart", configuration: latest.current.payload }),
  };
}
