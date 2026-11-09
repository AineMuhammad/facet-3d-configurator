"use client";

import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from "react";

type Tone = "neutral" | "success" | "error";
const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: Tone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback((message: string, tone: Tone = "neutral") => {
    clearTimeout(timer.current);
    setToast({ message, tone });
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        {toast && (
          <p className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-[#0d0d12]/95 py-2.5 pl-3.5 pr-4 text-sm font-medium text-white shadow-pop backdrop-blur [animation:toast-in_200ms_ease-out]">
            <span
              aria-hidden
              className={`size-2 rounded-full ${toast.tone === "error" ? "bg-[#ff6b5e]" : toast.tone === "success" ? "bg-[#3ddc97]" : "bg-white/60"}`}
            />
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
