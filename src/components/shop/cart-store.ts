"use client";

import { useSyncExternalStore } from "react";

export interface CartLine {
  key: string;
  slug: string;
  name: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  code: string;
  properties: { label: string; value: string }[];
}

const KEY = "facet-demo-cart";
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let memory = "[]"; // fallback when localStorage is unavailable (private mode, blocked storage)
let cachedRaw: string | null = null;
let cachedLines: CartLine[] = EMPTY;

function readRaw() {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function snapshot(): CartLine[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedLines = JSON.parse(raw) as CartLine[];
    } catch {
      cachedLines = EMPTY;
    }
  }
  return cachedLines;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function writeCart(lines: CartLine[]) {
  memory = JSON.stringify(lines);
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    // keep the in-memory copy
  }
  listeners.forEach((l) => l());
}

/** Demo cart persisted per browser; the server snapshot is empty to keep hydration stable. */
export function useCart() {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}
