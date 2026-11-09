"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Reads a browser-only value without a hydration mismatch: the server snapshot is used for
 * SSR and the first client render, then the real value. `read` must return a stable primitive.
 */
export function useBrowserValue<T extends string | boolean | number>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(subscribe, read, () => serverValue);
}

export const useOrigin = () => useBrowserValue(() => window.location.origin, "");
