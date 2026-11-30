"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePlan } from "@/context/PlanContext";
import { useProUpgrade } from "@/context/ProUpgradeContext";
import { useT } from "@/context/LanguageContext";

interface UploadButtonProps {
  onClick: () => void;
  onSync: () => void;
  syncing: boolean;
  syncDisabled: boolean;
}

function UploadIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  );
}

function SyncIcon({ spin = false, size = 18 }: { spin?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={spin ? "animate-spin" : ""} aria-hidden="true">
      {spin ? <path d="M21 12a9 9 0 1 1-6.219-8.56"/> : <>
        <path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/>
        <path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>
      </>}
    </svg>
  );
}

export default function UploadButton({ onClick, onSync, syncing, syncDisabled }: UploadButtonProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { isFree } = usePlan();
  const showUpgrade = useProUpgrade();
  const t = useT();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const handleSync = () => {
    setOpen(false);
    if (isFree) { showUpgrade("plans.proF2"); return; }
    if (syncDisabled) { router.push("/profile"); } else { onSync(); }
  };

  const handleUpload = () => {
    onClick();
    setOpen(false);
  };

  return (
    <>
      {/* ══════════════════════════════════════════════════════════════════════
          DESKTOP — two separate buttons (hidden on mobile)
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden sm:flex fixed bottom-8 right-8 z-50 items-center gap-2">
        {/* Sync / Connect Gmail */}
        <button
          onClick={handleSync}
          disabled={syncing}
          aria-label={isFree ? t("accessibility.gmailPro") : syncDisabled ? t("home.connectGmail") : syncing ? t("home.syncing") : t("home.syncGmail")}
          title={isFree ? t("accessibility.gmailPro") : syncDisabled ? t("home.connectGmail") : t("home.syncGmail")}
          className="relative flex items-center justify-center w-12 h-12 rounded-2xl text-white bg-[#090957] hover:bg-[#0c0c7a] active:scale-95 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.08)] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <SyncIcon spin={syncing} />
          {isFree && (
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center">
              <svg width="7" height="7" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round">
                <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
          )}
        </button>

        {/* Upload */}
        <button
          onClick={onClick}
          className="flex items-center gap-3 px-5 py-4 rounded-2xl text-white bg-[#090957] hover:bg-[#0c0c7a] active:scale-95 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.08)]"
        >
          <UploadIcon />
          <span className="text-sm font-bold">Agregar resumen</span>
        </button>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          MOBILE — speed dial (hidden on desktop)
      ══════════════════════════════════════════════════════════════════════ */}
      {/* Dimmed blur backdrop */}
      {open && (
        <div
          className="sm:hidden fixed inset-x-0 bottom-0 top-[88px] z-20 bg-black/40 backdrop-blur-sm transition-opacity duration-200"
          onClick={() => setOpen(false)}
        />
      )}

      <div id="quick-actions" className={`sm:hidden fixed bottom-7 right-6 z-50 flex flex-col items-end gap-3 ${open ? "pointer-events-auto" : "pointer-events-none"}`}>

        {/* Option: Subir desde archivos */}
        <div className={`flex items-center gap-3 transition-all duration-200 ${
          open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"
        }`} style={{ transitionDelay: open ? "75ms" : "0ms" }}>
          <span className="bg-white text-slate-800 font-black text-sm px-4 py-2.5 rounded-2xl shadow-lg whitespace-nowrap">
            Subir desde archivos
          </span>
          <button
            onClick={handleUpload}
            aria-label={t("accessibility.uploadFromFiles")}
            tabIndex={open ? 0 : -1}
            className="w-12 h-12 rounded-2xl bg-[#090957] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.45)] ring-2 ring-white/25 active:scale-95 transition-transform flex-shrink-0"
          >
            <UploadIcon />
          </button>
        </div>

        {/* Option: Gmail */}
        <div className={`flex items-center gap-3 transition-all duration-150 ${
          open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"
        }`}>
          <span className="bg-white text-slate-800 font-black text-sm px-4 py-2.5 rounded-2xl shadow-lg whitespace-nowrap flex items-center gap-2">
            {isFree
              ? <>Sincronizar Gmail <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-600">Pro</span></>
              : syncDisabled ? "Conectar Gmail"
              : syncing ? "Sincronizando..."
              : "Sincronizar con Gmail"}
          </span>
          <button
            onClick={handleSync}
            disabled={syncing}
            aria-label={isFree ? t("accessibility.syncGmailPro") : syncDisabled ? t("home.connectGmail") : syncing ? t("home.syncing") : t("upload.syncGmail")}
            tabIndex={open ? 0 : -1}
            className="w-12 h-12 rounded-2xl bg-[#090957] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.45)] ring-2 ring-white/25 active:scale-95 transition-transform flex-shrink-0 disabled:opacity-60"
          >
            <SyncIcon spin={syncing} />
          </button>
        </div>

        {/* Main ＋ button */}
        <button
          onClick={() => setOpen(v => !v)}
          className="w-14 h-14 rounded-2xl bg-[#090957] hover:bg-[#0c0c7a] text-white flex items-center justify-center shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.08)] active:scale-95 transition-all pointer-events-auto"
          aria-label={open ? t("accessibility.close") : t("upload.title")}
          aria-expanded={open}
          aria-controls="quick-actions"
        >
          <svg
            width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
            className={`transition-transform duration-200 ${open ? "rotate-45" : ""}`}
          >
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </button>
      </div>
    </>
  );
}
