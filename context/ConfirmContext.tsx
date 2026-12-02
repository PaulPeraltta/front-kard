"use client";

import { createContext, useContext, useState, useCallback, ReactNode, useId } from "react";
import { useDialog } from "@/hooks/useDialog";
import { useT } from "@/context/LanguageContext";

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (val: boolean) => void;
}

const ConfirmContext = createContext<((opts: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> =>
    new Promise(resolve => setPending({ options, resolve })), []);

  const handle = (val: boolean) => {
    pending?.resolve(val);
    setPending(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <ConfirmModal
          options={pending.options}
          onConfirm={() => handle(true)}
          onCancel={() => handle(false)}
        />
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used inside ConfirmProvider");
  return ctx;
}

function ConfirmModal({
  options,
  onConfirm,
  onCancel,
}: {
  options: ConfirmOptions;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useT();
  const { title, message, confirmLabel = "Eliminar", cancelLabel = "Cancelar", danger = true } = options;
  const titleId = useId();
  const dialogRef = useDialog<HTMLDivElement>(onCancel);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-5">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />

      {/* Card */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative bg-white rounded-3xl shadow-2xl shadow-black/25 w-full max-w-sm p-7 flex flex-col gap-5 animate-in fade-in zoom-in-95 duration-150"
      >

        {/* Icon */}
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${danger ? "bg-red-50" : "bg-slate-100"}`}>
          <svg
            width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke={danger ? "#ef4444" : "#64748b"}
            strokeWidth="2" strokeLinecap="round"
          >
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </div>

        {/* Text */}
        <div>
          <h2 id={titleId} className={`text-slate-800 font-black text-lg leading-tight mb-1 ${title ? "" : "sr-only"}`}>
            {title ?? t("accessibility.confirmAction")}
          </h2>
          <p className="text-slate-500 text-sm leading-relaxed">{message}</p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl border border-slate-200 text-slate-700 font-bold text-sm bg-white hover:bg-slate-50 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-3 rounded-2xl font-black text-sm transition-all active:scale-[0.98] ${
              danger
                ? "bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30"
                : "bg-[#090957] hover:bg-[#0c0c7a] text-white shadow-lg shadow-[#090957]/25"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
