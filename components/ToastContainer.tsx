"use client";

import { useEffect, useState } from "react";
import { useT } from "@/context/LanguageContext";

export interface Toast {
  id: string;
  type: "IMPORTED" | "MANUAL_REQUIRED" | "ALERTA";
  title: string;
  body: string | null;
}

interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const t = useT();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Slight delay so CSS transition fires
    const show = setTimeout(() => setVisible(true), 30);
    const hide = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(toast.id), 350);
    }, 5000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [toast.id, onDismiss]);

  const colors = {
    IMPORTED:        { bg: "bg-white border-slate-200",      icon: "text-navy bg-navy/10",           stroke: "currentColor" },
    MANUAL_REQUIRED: { bg: "bg-amber-50 border-amber-200",   icon: "text-amber-600 bg-amber-100",    stroke: "#d97706" },
    ALERTA:          { bg: "bg-red-50 border-red-200",       icon: "text-red-600 bg-red-100",        stroke: "#dc2626" },
  }[toast.type];

  return (
    <div
      className={`flex items-start gap-3 w-full max-w-sm px-4 py-3 rounded-2xl border shadow-lg shadow-black/10 transition-all duration-300 ${colors.bg} ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      }`}
    >
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${colors.icon}`}>
        {toast.type === "IMPORTED" && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={colors.stroke} strokeWidth="2" strokeLinecap="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="12" y2="17"/>
          </svg>
        )}
        {toast.type === "MANUAL_REQUIRED" && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={colors.stroke} strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        )}
        {toast.type === "ALERTA" && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={colors.stroke} strokeWidth="2" strokeLinecap="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-slate-800 font-black text-sm leading-tight">{toast.title}</p>
        {toast.body && <p className="text-slate-500 text-xs mt-0.5 leading-snug line-clamp-2">{toast.body}</p>}
      </div>

      <button
        onClick={() => { setVisible(false); setTimeout(() => onDismiss(toast.id), 350); }}
        aria-label={t("accessibility.dismissNotification")}
        className="w-6 h-6 flex items-center justify-center rounded-full text-text-secondary hover:text-slate-700 hover:bg-slate-100 transition-all flex-shrink-0"
      >
        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M18 6 6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>
  );
}

interface ToastContainerProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

export default function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-24 right-6 z-50 flex flex-col gap-2 items-end pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className="pointer-events-auto w-full max-w-sm">
          <ToastItem toast={t} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
}
