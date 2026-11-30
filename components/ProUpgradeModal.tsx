"use client";

import { useId } from "react";
import { useT } from "@/context/LanguageContext";
import { useDialog } from "@/hooks/useDialog";

const PRO_FEATURES = [
  "plans.proF2",
  "plans.proF3",
  "plans.proF4",
  "plans.proF5",
  "plans.proF6",
];

const FREE_FEATURES = [
  "plans.freeF1",
  "plans.freeF2",
  "plans.freeF3",
  "plans.freeF4",
  "plans.freeF5",
];

const FREE_LIMITATIONS = [
  "plans.freeL1",
  "plans.freeL2",
  "plans.freeL3",
  "plans.freeL4",
  "plans.freeL5",
];

interface Props {
  featureKey?: string;
  onClose: () => void;
}

export default function ProUpgradeModal({ featureKey, onClose }: Props) {
  const t = useT();
  const titleId = useId();
  const dialogRef = useDialog<HTMLDivElement>(onClose);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-6 bg-black/60 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="bg-white w-full sm:max-w-sm rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[88vh]"
      >

        {/* Dark header */}
        <div className="bg-gradient-to-br from-[#090957] to-[#1a1a8c] px-6 pt-7 pb-6 rounded-t-[2rem] flex-shrink-0">
          <div className="flex items-start justify-between mb-4">
            <div className="w-11 h-11 rounded-2xl bg-[#5ce1e6]/15 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-[#5ce1e6]">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("accessibility.closeDialog")}
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/50 hover:bg-white/20 transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <p className="text-[9px] font-black uppercase tracking-widest text-[#5ce1e6]/60 mb-0.5">
            {t("upgrade.title")}
          </p>
          <h2 id={titleId} className="text-white font-black text-xl leading-tight">
            {t("upgrade.subtitle")}
          </h2>

          {/* Highlighted feature the user tried to access */}
          {featureKey && (
            <div className="mt-4 flex items-center gap-3 bg-white/8 rounded-xl px-3.5 py-3 border border-white/10">
              <div className="w-7 h-7 rounded-xl bg-[#5ce1e6]/20 flex items-center justify-center flex-shrink-0">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#5ce1e6" strokeWidth="2.5" strokeLinecap="round">
                  <rect x="3" y="11" width="18" height="11" rx="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-white/40 text-[10px] font-bold leading-none mb-0.5">
                  {t("upgrade.tryingToUse")}
                </p>
                <p className="text-white font-black text-sm leading-tight truncate">
                  {t(featureKey)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">

          {/* Pro features */}
          <div>
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-3">
              {t("upgrade.alsoGet")}
            </p>
            <ul className="space-y-2">
              {PRO_FEATURES.map(key => (
                <li key={key} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${key === featureKey ? "bg-[#090957]/6 border border-[#090957]/10" : ""}`}>
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 ${key === featureKey ? "bg-amber-100" : "bg-amber-50"}`}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-amber-400">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                  </div>
                  <span className={`text-sm font-bold ${key === featureKey ? "text-[#090957]" : "text-slate-700"}`}>
                    {t(key)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Free plan: what you have vs what you're missing */}
          <div className="rounded-2xl border border-slate-100 overflow-hidden">
            <div className="bg-slate-50 px-4 py-3">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                {t("upgrade.yourPlan")}
              </p>
            </div>
            <ul className="divide-y divide-slate-50 px-4 py-2">
              {FREE_FEATURES.map(key => (
                <li key={key} className="flex items-start gap-2.5 py-2 text-xs text-slate-500">
                  <svg className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  {t(key)}
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-100 bg-red-50/40 px-4 py-2">
              <p className="text-[9px] font-black uppercase tracking-widest text-red-400/60 mb-1 pt-1">{t("plans.trialWillLose")}</p>
              <ul className="divide-y divide-red-50 pb-1">
                {FREE_LIMITATIONS.map(key => (
                  <li key={key} className="flex items-start gap-2.5 py-2 text-xs text-slate-500">
                    <svg className="w-3.5 h-3.5 text-red-300 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path d="M18 6 6 18M6 6l12 12"/>
                    </svg>
                    {t(key)}
                  </li>
                ))}
              </ul>
            </div>
          </div>

        </div>

        {/* Fixed bottom CTAs */}
        <div className="px-6 pt-4 pb-8 flex-shrink-0 border-t border-slate-100 space-y-2">
          <button
            disabled
            className="w-full flex items-center justify-center gap-2 bg-[#090957] text-white font-black py-4 rounded-2xl text-sm opacity-40 cursor-not-allowed"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            {t("plans.upgradeComingSoon")}
          </button>
          <p className="text-center text-[10px] text-slate-400 font-medium">
            {t("upgrade.ctaHint")}
          </p>
          <button
            onClick={onClose}
            className="w-full py-3 text-slate-400 font-bold text-sm hover:text-slate-600 transition-colors"
          >
            {t("upgrade.dismiss")}
          </button>
        </div>

      </div>
    </div>
  );
}
