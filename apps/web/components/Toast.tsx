"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

interface ToastApi {
  notify: (message: string, tone?: "info" | "success" | "warning" | "danger") => void;
}

const Ctx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: string; message: string; tone: "info" | "success" | "warning" | "danger" } | null>(null);

  const notify = useCallback<ToastApi["notify"]>((message, tone = "info") => {
    setToast({ id: Math.random().toString(36).slice(2, 8), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <Ctx.Provider value={{ notify }}>
      {children}
      {toast && <div className={`toast ${toast.tone}`}>{toast.message}</div>}
    </Ctx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
