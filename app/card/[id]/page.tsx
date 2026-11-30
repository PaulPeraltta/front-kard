"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useConfirm } from "@/context/ConfirmContext";
import { getBankTheme } from "@/utils/bankColors";
import { getPaymentLink } from "@/utils/bankLinks";
import { openExternal } from "@/utils/openExternal";
import { getUrgencyBadge } from "@/utils/urgency";
import AppHeader from "@/components/AppHeader";
import BankLogo from "@/components/BankLogo";
import FranchiseLogo from "@/components/FranchiseLogo";
import type { Statement } from "@/components/StatementCard";
import { useT } from "@/context/LanguageContext";
import { usePlan } from "@/context/PlanContext";
import { useProUpgrade } from "@/context/ProUpgradeContext";
import { fmtDate as fmtDateUtil, fmtDateShort } from "@/utils/formatDate";
import { apiFetch } from "@/utils/apiFetch";

const API = process.env.NEXT_PUBLIC_API_URL;

interface Consumption {
  id: string;
  date: string;
  description: string;
  amount: string | number;
  currency: string;
  category: string | null;
  installment: string | null;
}

function CategoryIcon({ category }: { category: string | null }) {
  const cls = "w-4 h-4 flex-shrink-0";
  switch (category) {
    case "Supermercado":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>;
    case "Restaurante":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>;
    case "Combustible":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 22V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M2 22h14"/><path d="M13 4h1a2 2 0 0 1 2 2v2.5l2 1V18a1 1 0 0 1-2 0v-3h-3"/><line x1="7" y1="8" x2="9" y2="8"/></svg>;
    case "Farmacia":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 12h6"/><path d="M12 9v6"/></svg>;
    case "Indumentaria":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.57a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.57a2 2 0 0 0-1.34-2.23z"/></svg>;
    case "Electrónica":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>;
    case "Entretenimiento":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>;
    case "Transporte":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="m16 8 5 5"/><path d="M21 13v4a1 1 0 0 1-1 1h-1"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
    case "Salud":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>;
    case "Servicios":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>;
    case "Viajes":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21 4 19 4c-2 0-2.5 1-3.5 2.5L12 10 3.8 8.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 14l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 6.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>;
    case "Educación":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>;
    case "Comisión":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>;
    case "Impuesto":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="12" y2="17"/></svg>;
    case "Impuesto PAIS":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>;
    default:
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
  }
}

const fmt = (amount: string | number, currency: string) => {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(n)) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency", currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
};

const fmtDate = (d: string) => fmtDateUtil(d);

const FREE_CONSUMPTION_LIMIT = 3;

const PURCHASE_CATEGORIES = new Set([
  "Supermercado","Restaurante","Combustible","Farmacia","Indumentaria",
  "Electrónica","Entretenimiento","Transporte","Salud","Viajes","Educación","Otros",
]);

const TAX_DESC_PATTERN = /iibb|ing.*bruto|ingresos bruto|perc.*iibb|iva|sellos|imp\.?\s*sellos|comis[ií]on|mantenimiento|plan turbo|costo.*mantenimiento/i;

function resolveCategory(c: Consumption): string {
  if (c.category === "Impuesto PAIS") return "Impuesto PAIS";
  if (c.category === "Comisión" || c.category === "Impuesto") return "cargo";
  if (c.category === "Otros" && TAX_DESC_PATTERN.test(c.description)) return "cargo";
  return "compra";
}

const toNum = (v: string | number) => typeof v === "string" ? parseFloat(v) : Number(v);
const sumAmounts = (items: Consumption[]) => items.reduce((s, c) => s + toNum(c.amount), 0);

function cleanDesc(description: string, installment: string | null): string {
  if (!installment) return description;
  // Strip trailing "X/Y" or "cuota X/Y" patterns that duplicate the installment column
  return description.replace(/\s+(?:cuotas?\s*)?\d+\/\d+\s*$/i, "").trim();
}

function ConsumptionRow({ c, showInstallmentCol }: { c: Consumption; showInstallmentCol?: boolean }) {
  const txDate = fmtDateShort(c.date);
  const isCredit = toNum(c.amount) < 0;
  return (
    <li className={`flex items-center gap-2 px-4 py-3 transition-colors ${isCredit ? "bg-emerald-50/40 hover:bg-emerald-50/70" : "hover:bg-slate-50/70"}`}>

      {/* Icon — hidden on mobile to save space */}
      <div className={`hidden sm:flex w-8 h-8 rounded-xl items-center justify-center flex-shrink-0 ${isCredit ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500"}`}>
        {isCredit ? (
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
        ) : (
          <CategoryIcon category={c.category} />
        )}
      </div>

      {/* Description — takes remaining space */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className={`font-bold text-xs sm:text-sm truncate leading-tight ${isCredit ? "text-emerald-800" : "text-slate-800"}`}>
            {cleanDesc(c.description, c.installment)}
          </p>
          {isCredit && (
            <span className="flex-shrink-0 text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-600">
              Crédito
            </span>
          )}
        </div>
        <p className="text-slate-400 text-[10px] truncate">{txDate}</p>
      </div>

      {/* Installment — fixed narrow column */}
      {showInstallmentCol && (
        <div className="w-12 flex-shrink-0 text-center">
          {c.installment ? (
            <span className="text-xs font-black text-[#090957] bg-[#090957]/8 px-1.5 py-0.5 rounded-lg">
              {c.installment}
            </span>
          ) : (
            <span className="text-xs text-slate-200">—</span>
          )}
        </div>
      )}

      {/* Amount — fixed width, right-aligned */}
      <div className="w-24 flex-shrink-0 text-right">
        <p className={`font-black text-xs sm:text-sm leading-tight ${isCredit ? "text-emerald-600" : "text-slate-800"}`}>
          {fmt(c.amount, c.currency)}
        </p>
        <p className="text-slate-400 text-[10px]">{c.currency}</p>
      </div>

    </li>
  );
}

function ConsumptionPaywallCTA({ hiddenCount }: { hiddenCount: number }) {
  const t = useT();
  const showUpgrade = useProUpgrade();

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-1.5">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#090957" strokeWidth="2.5" strokeLinecap="round">
            <rect x="3" y="11" width="18" height="11" rx="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
          <span className="text-[9px] font-black uppercase tracking-widest text-[#090957]/50">{t("paywall.proOnly")}</span>
        </div>
        <span className="text-xs font-bold text-slate-400">{t("paywall.moreHidden", { n: hiddenCount })}</span>
      </div>
      <button
        onClick={() => showUpgrade("plans.proF1")}
        className="px-4 py-1.5 bg-[#090957] text-white text-xs font-black rounded-xl hover:bg-[#0c0c7a] transition-colors"
      >
        {t("paywall.upgradeCta")} →
      </button>
    </div>
  );
}

function ConsumptionBox({
  label, items, currency, defaultCount = 3, accentColor, freeLimit,
}: {
  label: string; items: Consumption[]; currency?: string;
  defaultCount?: number; accentColor?: string; freeLimit?: number;
}) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  const moreRef   = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  const isPaywalled = freeLimit !== undefined && items.length > freeLimit;
  const visible = isPaywalled
    ? items.slice(0, freeLimit)
    : (expanded ? items : items.slice(0, defaultCount));
  const hidden = !isPaywalled ? items.length - defaultCount : 0;
  const total = currency ? sumAmounts(items) : null;
  const hasInstallments = items.some(c => c.installment);

  const toggle = () => {
    setExpanded(v => {
      const next = !v;
      if (next) {
        setTimeout(() => {
          moreRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 50);
      } else {
        setTimeout(() => {
          headerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 50);
      }
      return next;
    });
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div ref={headerRef} className={`flex items-center justify-between px-4 pt-4 pb-3 ${accentColor ?? ""}`}>
        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{label}</p>
        {total !== null && currency && (
          <div className="flex items-baseline gap-1">
            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Total</span>
            <p className="text-base sm:text-xl font-black text-slate-800">{fmt(total, currency)}</p>
          </div>
        )}
      </div>

      {/* Column headers */}
      <div className="flex items-center gap-2 px-4 pb-1.5 border-b border-slate-100">
        <div className="hidden sm:block w-8 flex-shrink-0" />
        <p className="flex-1 text-[9px] font-black uppercase tracking-widest text-slate-300">{t("card.colDescription")}</p>
        {hasInstallments && <p className="w-12 flex-shrink-0 text-[9px] font-black uppercase tracking-widest text-slate-300 text-center">{t("card.colInstallment")}</p>}
        <p className="w-24 flex-shrink-0 text-[9px] font-black uppercase tracking-widest text-slate-300 text-right">{t("card.colTotal")}</p>
      </div>

      {/* Rows */}
      <div className={isPaywalled ? "relative" : undefined}>
        <ul className="divide-y divide-slate-50">
          {visible.map(c => <ConsumptionRow key={c.id} c={c} showInstallmentCol={hasInstallments} />)}
        </ul>
        {isPaywalled && (
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-b from-transparent to-white pointer-events-none" />
        )}
      </div>

      {/* Paywall CTA */}
      {isPaywalled && <ConsumptionPaywallCTA hiddenCount={items.length - (freeLimit ?? 0)} />}

      {/* Ver más / Ver menos — only when not paywalled */}
      {!isPaywalled && items.length > defaultCount && (
        <button
          onClick={toggle}
          className="w-full flex items-center justify-center gap-1.5 py-3.5 text-xs font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors duration-150 border-t border-slate-100"
        >
          {expanded ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="m18 15-6-6-6 6"/></svg>
              {t("card.viewLess")}
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="m6 9 6 6 6-6"/></svg>
              {t("card.viewMore", { n: hidden })}
            </>
          )}
        </button>
      )}

      {/* Scroll anchor — placed after the list so scrollIntoView reveals new items */}
      {expanded && <div ref={moreRef} />}
    </div>
  );
}

function ImpuestoPaisBox({ items }: { items: Consumption[] }) {
  const t = useT();
  const { isPro } = usePlan();
  const showUpgrade = useProUpgrade();
  const total = sumAmounts(items);

  const GlobeIcon = () => (
    <div className="w-10 h-10 rounded-2xl bg-[#5ce1e6]/10 flex items-center justify-center flex-shrink-0">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5ce1e6" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
      </svg>
    </div>
  );

  if (!isPro) {
    const blurLevels = [3, 6, 9];
    return (
      <div className="bg-[#090957] rounded-3xl overflow-hidden shadow-lg shadow-[#090957]/15">
        {/* Teaser header */}
        <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <p className="text-[9px] font-black uppercase tracking-widest text-white/50">Impuesto PAIS</p>
              <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#5ce1e6]/20 text-[#5ce1e6]">
                Recuperable
              </span>
            </div>
            <p className="text-white font-black text-base leading-snug mt-1">{t("paywall.impuestoPaisTeaser")}</p>
          </div>
          <GlobeIcon />
        </div>

        {/* Blurred rows preview */}
        <div className="bg-white/5 border-t border-white/10 relative overflow-hidden">
          {items.slice(0, 3).map((c, i) => {
            const txDate = fmtDateShort(c.date);
            return (
              <div key={c.id} className="flex items-center gap-4 px-5 py-3 pointer-events-none select-none" style={{ filter: `blur(${blurLevels[i] ?? 9}px)` }}>
                <div className="flex-1 min-w-0">
                  <p className="text-white/80 font-bold text-sm truncate">{c.description}</p>
                  <p className="text-white/35 text-xs mt-0.5">{txDate}</p>
                </div>
                <p className="text-[#5ce1e6] font-black text-sm flex-shrink-0">{fmt(c.amount, c.currency)}</p>
              </div>
            );
          })}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#090957]/40 to-[#090957]/95 pointer-events-none" />
        </div>

        {/* CTA */}
        <div className="flex flex-col items-center gap-2 px-5 pt-3 pb-5">
          <p className="text-white/50 text-xs text-center">{t("paywall.unlockExact")}</p>
          <button
            onClick={() => showUpgrade("plans.proF1")}
            className="px-5 py-2 bg-[#5ce1e6] text-[#090957] text-xs font-black rounded-xl hover:bg-[#4dd4d9] transition-colors"
          >
            {t("paywall.upgradeCta")} →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#090957] rounded-3xl overflow-hidden shadow-lg shadow-[#090957]/15">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <p className="text-[9px] font-black uppercase tracking-widest text-white/50">Impuesto PAIS</p>
            <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#5ce1e6]/20 text-[#5ce1e6]">
              Recuperable
            </span>
          </div>
          <p className="text-white font-black text-xl leading-tight">{fmt(total, "ARS")}</p>
          <p className="text-white/40 text-[10px] mt-1">También aparece como DB.RG 5617 30%</p>
        </div>
        <GlobeIcon />
      </div>

      {/* Rows */}
      <div className="bg-white/5 border-t border-white/10">
        {items.map(c => {
          const txDate = fmtDateShort(c.date);
          return (
            <div key={c.id} className="flex items-center gap-4 px-5 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-white/80 font-bold text-sm truncate">{c.description}</p>
                <p className="text-white/35 text-xs mt-0.5">{txDate}</p>
              </div>
              <p className="text-[#5ce1e6] font-black text-sm flex-shrink-0">{fmt(c.amount, c.currency)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChargesBox({ items }: { items: Consumption[] }) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  const total = sumAmounts(items);
  const hasCredits = items.some(c => toNum(c.amount) < 0);
  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50/60 transition-colors"
      >
        <div>
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t("card.charges")}</p>
          {hasCredits && (
            <p className="text-[9px] text-emerald-600 font-bold mt-0.5">Incluye deducciones</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Neto</span>
            <p className={`text-xl font-black ${total <= 0 ? "text-emerald-600" : "text-slate-700"}`}>{fmt(total, "ARS")}</p>
          </div>
          <svg
            width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round"
            className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </div>
      </button>
      {expanded && (
        <ul className="divide-y divide-slate-50 border-t border-slate-100">
          {items.map(c => <ConsumptionRow key={c.id} c={c} />)}
        </ul>
      )}
    </div>
  );
}

type SortKey = "fecha" | "cuotas" | "monto";

function parseInstallmentRemaining(installment: string | null): number {
  if (!installment) return -1;
  const parts = installment.split("/");
  if (parts.length !== 2) return -1;
  const current = parseInt(parts[0], 10);
  const total   = parseInt(parts[1], 10);
  if (isNaN(current) || isNaN(total)) return -1;
  return total - current;
}

function sortConsumptions(items: Consumption[], key: SortKey): Consumption[] {
  const copy = [...items];
  if (key === "fecha") {
    return copy.sort((a, b) => b.date.localeCompare(a.date)); // más reciente primero
  }
  if (key === "cuotas") {
    return copy.sort((a, b) => {
      const ra = parseInstallmentRemaining(a.installment);
      const rb = parseInstallmentRemaining(b.installment);
      // Items sin cuotas al final
      if (ra === -1 && rb === -1) return 0;
      if (ra === -1) return 1;
      if (rb === -1) return -1;
      return rb - ra; // más cuotas restantes primero
    });
  }
  if (key === "monto") {
    return copy.sort((a, b) => toNum(b.amount) - toNum(a.amount));
  }
  return copy;
}

function SortBar({ value, onChange }: { value: SortKey; onChange: (k: SortKey) => void }) {
  const t = useT();
  const opts: { key: SortKey; labelKey: string }[] = [
    { key: "fecha",  labelKey: "card.sortDate" },
    { key: "cuotas", labelKey: "card.sortInstallments" },
    { key: "monto",  labelKey: "card.sortAmount" },
  ];
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 mr-1">{t("card.sortLabel")}</span>
      {opts.map(o => (
        <button
          key={o.key}
          onClick={() => onChange(o.key)}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all ${
            value === o.key
              ? "bg-[#090957] text-white"
              : "bg-white border border-slate-200 text-slate-500 hover:border-[#090957]/30 hover:text-[#090957]"
          }`}
        >
          {t(o.labelKey)}
        </button>
      ))}
    </div>
  );
}

function ConsumptionsList({ consumptions }: { consumptions: Consumption[] }) {
  const t = useT();
  const { isPro } = usePlan();
  const [sortKey, setSortKey] = useState<SortKey>("fecha");

  const sorted = sortConsumptions(consumptions, sortKey);
  const freeLimit = isPro ? undefined : FREE_CONSUMPTION_LIMIT;

  const purchasesARS = sorted.filter(c => c.currency === "ARS" && resolveCategory(c) === "compra");
  const purchasesUSD = sorted.filter(c => c.currency === "USD" && resolveCategory(c) === "compra");
  const impuestoPais = sorted.filter(c => resolveCategory(c) === "Impuesto PAIS");
  const otherCharges = sorted.filter(c => resolveCategory(c) === "cargo");

  return (
    <div className="space-y-4">
      <SortBar value={sortKey} onChange={setSortKey} />
      {purchasesARS.length > 0 && (
        <ConsumptionBox label={t("card.consumptionsARS")} items={purchasesARS} currency="ARS" defaultCount={5} freeLimit={freeLimit} />
      )}
      {purchasesUSD.length > 0 && (
        <ConsumptionBox label={t("card.consumptionsUSD")} items={purchasesUSD} currency="USD" defaultCount={5} freeLimit={freeLimit} />
      )}
      {impuestoPais.length > 0 && (
        <ImpuestoPaisBox items={impuestoPais} />
      )}
      {otherCharges.length > 0 && (
        <ChargesBox items={otherCharges} />
      )}
    </div>
  );
}

function calcInterest(tna: number, balance: number) {
  const daily    = tna / 100 / 365;
  const interest = balance * daily * 30;
  const iva      = interest * 0.21;
  return { interest, iva, total: interest + iva };
}

function InterestCalculatorModal({ tna, amountDue, currency, onClose }: {
  tna: string; amountDue: string; currency: string; onClose: () => void;
}) {
  const t = useT();
  const tnaNum = parseFloat(tna);
  const [balance, setBalance] = useState((parseFloat(amountDue) || 0).toFixed(2));
  const balNum = parseFloat(balance) || 0;
  const { interest, iva, total } = calcInterest(tnaNum, balNum);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/50 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-7 pt-7 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#090957]/8 flex items-center justify-center flex-shrink-0">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#090957" strokeWidth="2" strokeLinecap="round">
                <rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/>
                <line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="12" y2="14"/>
              </svg>
            </div>
            <div>
              <h2 className="text-[#090957] font-black text-lg leading-none">Calculadora</h2>
              <p className="text-slate-400 text-xs mt-0.5">TNA {tnaNum}% · 30 días</p>
            </div>
          </div>
          <button onClick={onClose} aria-label={t("accessibility.closeDialog")} className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 transition-all">✕</button>
        </div>

        <div className="h-px bg-slate-100 mx-7" />

        <div className="px-7 py-6 space-y-4">
          {/* Input */}
          <div>
            <label className="block text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2">
              Saldo que no vas a pagar
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-black text-sm">$</span>
              <input
                type="number"
                value={balance}
                onChange={e => setBalance(e.target.value)}
                className="w-full pl-8 pr-4 py-3 rounded-2xl border border-slate-200 text-slate-800 font-black text-sm focus:outline-none focus:ring-2 focus:ring-[#090957]/20 focus:border-[#090957] transition-all"
              />
            </div>
          </div>

          {balNum > 0 && (
            <>
              {/* Breakdown rows */}
              <div className="space-y-2">
                <div className="flex justify-between items-center py-2.5 px-4 bg-slate-50 rounded-2xl">
                  <div>
                    <p className="text-xs font-bold text-slate-600">Interés mensual</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">TNA {tnaNum}% ÷ 365 × 30 días</p>
                  </div>
                  <p className="text-sm font-black text-slate-800">{fmt(interest, currency)}</p>
                </div>
                <div className="flex justify-between items-center py-2.5 px-4 bg-slate-50 rounded-2xl">
                  <div>
                    <p className="text-xs font-bold text-slate-600">IVA sobre interés</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">21% sobre el interés</p>
                  </div>
                  <p className="text-sm font-black text-slate-800">{fmt(iva, currency)}</p>
                </div>
              </div>

              {/* Result */}
              <div className="rounded-2xl bg-[#090957]/5 border border-[#090957]/10 px-4 py-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Este mes, por no pagar{" "}
                  <span className="font-black text-slate-800">{fmt(balNum, currency)}</span>, vas a pagar{" "}
                  <span className="font-black text-[#090957]">{fmt(interest, currency)}</span> de intereses +{" "}
                  <span className="font-black text-[#090957]">{fmt(iva, currency)}</span> de IVA en tu próximo resumen.
                </p>
                <div className="flex items-baseline gap-1.5 mt-3 pt-3 border-t border-[#090957]/10">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Total adicional</span>
                  <span className="text-xl font-black text-[#090957]">{fmt(total, currency)}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, large }: { label: string; value: string; large?: boolean }) {
  return (
    <div>
      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">{label}</p>
      <p className={`font-black text-slate-800 leading-tight ${large ? "text-2xl" : "text-sm"}`}>{value}</p>
    </div>
  );
}


export default function CardDetailPage() {
  const { data: session } = useSession();
  const params       = useParams();
  const router       = useRouter();
  const confirm      = useConfirm();
  const t            = useT();
  const { isPro }    = usePlan();
  const showUpgrade  = useProUpgrade();
  const id           = params.id as string;

  const [allStatements, setAllStatements]   = useState<Statement[]>([]);
  const [consumptions, setConsumptions]     = useState<Consumption[]>([]);
  const [loading, setLoading]               = useState(true);
  const [loadingConsumptions, setLoadingConsumptions] = useState(true);
  const [showCalcModal, setShowCalcModal]   = useState(false);
  const [markingPaid, setMarkingPaid]       = useState(false);

  useEffect(() => {
    if (!session?.user?.id) return;
    apiFetch(`${API}/api/v1/statements/user/${session.user.id}`)
      .then(r => r.json())
      .then(data => { setAllStatements(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [session]);

  useEffect(() => {
    if (!id) return;
    apiFetch(`${API}/api/v1/statements/${id}/consumptions`)
      .then(r => r.json())
      .then(data => { setConsumptions(Array.isArray(data) ? data : []); })
      .catch(() => {})
      .finally(() => setLoadingConsumptions(false));
  }, [id]);

  const cardGroup: Statement[] = useMemo(() => {
    const base = allStatements.find(s => s.id === id);
    if (!base) return [];
    return allStatements.filter(
      s => s.bank_name === base.bank_name &&
           s.last_four_digits === base.last_four_digits &&
           s.due_date === base.due_date
    );
  }, [allStatements, id]);

  if (!session) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <p className="text-slate-400">{t("card.loginRequired")}</p>
    </div>
  );

  if (loading) return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <div className="flex items-center justify-center py-40">
        <div className="w-10 h-10 border-4 border-[#090957] border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  );

  if (cardGroup.length === 0) return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <div className="flex flex-col items-center justify-center py-40 text-center px-6">
        <p className="text-slate-400 font-bold mb-4">{t("card.notFound")}</p>
        <button onClick={() => router.back()} className="text-[#090957] font-black hover:underline text-sm">← {t("card.back")}</button>
      </div>
    </div>
  );

  const base      = cardGroup[0];
  const theme     = getBankTheme(base.bank_name);
  const conMinimo = cardGroup.find(t => t.minimum_payment && parseFloat(t.minimum_payment) > 0) ?? base;
  const isFullyPaid = cardGroup.every(statement => statement.payment_status === "FULLY_PAID");

  const handleMarkPaid = async (newStatus: "FULLY_PAID" | "MINIMUM_PAID" | "PENDING") => {
    setMarkingPaid(true);
    try {
      const res = await apiFetch(
        `${API}/api/v1/statements/${base.id}/mark-paid`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: newStatus }),
        }
      );
      if (!res.ok) throw new Error();
      const updated: Statement[] = await res.json();
      setAllStatements(prev =>
        prev.map(s => {
          const u = updated.find(u => u.id === s.id);
          return u ? { ...s, ...u } : s;
        })
      );
    } catch {}
    setMarkingPaid(false);
  };

  // Savings chip: ARS statements paid on time with a TNA
  const savedInterest = cardGroup.reduce((total, s) => {
    if (
      s.payment_status === "FULLY_PAID" &&
      s.paid_at &&
      s.interest_rate_tna &&
      s.currency === "ARS"
    ) {
      const paidDate = s.paid_at.split("T")[0];
      if (paidDate <= s.due_date) {
        const amount = parseFloat(s.amount_due);
        const tna = parseFloat(s.interest_rate_tna);
        return total + amount * (tna / 100 / 365) * 30 * 1.21;
      }
    }
    return total;
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50">

      <AppHeader />

      <main className="max-w-6xl mx-auto px-5 md:px-12 py-5 md:py-8 space-y-5 md:space-y-8">

        {/* Back */}
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-700 text-xs font-bold transition-colors"
        >
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          {t("card.back")}
        </button>

        {/* ── Impuesto PAIS / USD banner ── */}
        {(() => {
          const hasUSD = consumptions.some(c => c.currency === "USD");
          const impuestoPais = consumptions.filter(c => c.category === "Impuesto PAIS");
          const totalPais = impuestoPais.reduce((s, c) => s + (typeof c.amount === "string" ? parseFloat(c.amount) : c.amount), 0);
          if (!hasUSD || impuestoPais.length === 0) return null;
          return (
            <div className="relative rounded-2xl bg-[#090957] px-3 py-2.5 sm:px-6 sm:py-5 overflow-hidden shadow-xl shadow-[#090957]/20">
              <div className="absolute inset-0 bg-gradient-to-br from-[#090957] to-[#1a1a8c] pointer-events-none" />
              <div className="absolute -top-8 -right-8 w-36 h-36 rounded-full bg-[#5ce1e6]/10 blur-2xl pointer-events-none" />
              <div className="relative flex items-center gap-3">
                <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#5ce1e6]/15 flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5ce1e6" strokeWidth="2.5" strokeLinecap="round">
                    <circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  {isPro ? (
                    <>
                      <p className="text-white font-black text-xs sm:text-sm leading-tight truncate sm:whitespace-normal">{t("card.impuestoPaisTitle")}</p>
                      <p className="hidden sm:block text-white/60 text-xs mt-1 leading-relaxed">
                        {t("card.impuestoPaisBody", { amount: fmt(totalPais, "ARS") })}
                      </p>
                      <p className="sm:hidden text-[#5ce1e6] font-black text-xs mt-0.5">{fmt(totalPais, "ARS")} a descontar</p>
                    </>
                  ) : (
                    <>
                      <p className="text-white font-black text-xs sm:text-sm leading-tight">{t("paywall.impuestoPaisTeaser")}</p>
                      <button
                        onClick={() => showUpgrade("plans.proF1")}
                        className="mt-1.5 text-[#5ce1e6] text-[10px] font-black hover:underline"
                      >
                        {t("paywall.unlockExact")} →
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ── Top section: card + info ── */}
        <div className="flex flex-col lg:flex-row gap-5 md:gap-8 items-start">

          {/* Credit card visual */}
          <div className="w-full lg:w-[52%] flex-shrink-0">
            <div
              className={`relative w-full rounded-[1.6rem] bg-gradient-to-br ${theme.gradient} overflow-hidden shadow-2xl shadow-black/20`}
              style={{ aspectRatio: "85.6 / 54" }}
            >
              {/* Gloss */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/10 pointer-events-none" />
              <div className="absolute -top-12 -right-12 w-60 h-60 rounded-full bg-white/10 blur-3xl pointer-events-none" />

              {/* Row 1: Bank logo + Franchise */}
              <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
                <BankLogo bankName={base.bank_name} size={38} />
                <FranchiseLogo franchise={base.card_franchise} className="h-6 w-auto sm:h-8" light />
              </div>

              {/* Row 2: Chip */}
              <div className="absolute left-5 sm:left-8" style={{ top: "36%" }}>
                <img src="/chip.png" alt="chip" className="h-10 w-auto sm:h-14 object-contain" />
              </div>

              {/* Row 3: Card number + alias */}
              <div className="absolute bottom-0 left-0 right-0 px-5 pb-5 sm:px-8 sm:pb-7">
                <p className="font-mono text-white/85 tracking-[0.1em] sm:tracking-[0.22em] text-sm sm:text-lg font-semibold drop-shadow">
                  {base.last_four_digits === "----"
                    ? "•••• •••• •••• ────"
                    : `•••• •••• •••• ${base.last_four_digits}`}
                </p>
                {base.payment_alias && (
                  <p className="text-white/45 text-[10px] sm:text-[11px] font-bold uppercase tracking-widest mt-0.5 truncate">
                    {base.payment_alias}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Info panel */}
          <div className="w-full flex-1 space-y-4">

            {/* Bank + franchise */}
            <div className="flex items-center gap-3">
              <BankLogo bankName={base.bank_name} size={36} />
              <div>
                <p className="text-slate-800 font-black text-lg leading-tight">{base.bank_name}</p>
                <p className="text-slate-400 text-xs font-bold">{base.card_franchise}</p>
              </div>
            </div>

            {/* Grid of details */}
            <div className="grid grid-cols-2 gap-3">
              {cardGroup.map(stmt => (
                <div key={stmt.id} className="col-span-2">
                  <InfoRow
                    label={`${t("card.totalDue")}${cardGroup.length > 1 ? ` (${stmt.currency})` : ""}`}
                    value={fmt(stmt.amount_due, stmt.currency)}
                    large
                  />
                </div>
              ))}

              <InfoRow
                label={t("card.minimumPayment")}
                value={
                  conMinimo.minimum_payment && parseFloat(conMinimo.minimum_payment) > 0
                    ? fmt(conMinimo.minimum_payment, conMinimo.currency)
                    : t("card.noMinimum")
                }
              />

              {!isFullyPaid && base.interest_rate_tna && parseFloat(base.interest_rate_tna) > 0 && (() => {
                const arsStmt = cardGroup.find(s => s.currency === "ARS") ?? base;
                const { total } = calcInterest(parseFloat(base.interest_rate_tna), parseFloat(arsStmt.amount_due) || 0);
                return (
                  <button
                    onClick={() => setShowCalcModal(true)}
                    className="text-left group"
                  >
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">{t("card.ifNotPaid")}</p>
                    <p className="text-sm font-black text-red-500 leading-tight group-hover:text-red-600 transition-colors">
                      +{fmt(total, arsStmt.currency)}
                    </p>
                    <p className="text-[9px] text-slate-400 mt-0.5 font-semibold group-hover:text-[#090957] transition-colors">{t("card.calculate")}</p>
                  </button>
                );
              })()}

              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">{t("card.dueDate")}</p>
                <p className="font-black text-slate-800 text-sm leading-tight">{fmtDate(base.due_date)}</p>
                {base.payment_status === "PENDING" && (() => {
                  const b = getUrgencyBadge(base.due_date);
                  return (
                    <span className={`inline-block text-[9px] font-black px-2.5 py-1 rounded-full mt-1.5 ${b.cls}`}>
                      {t(b.labelKey, b.vars)}
                    </span>
                  );
                })()}
              </div>

              {base.closing_date && (
                <InfoRow label={t("card.closingDate")} value={fmtDate(base.closing_date)} />
              )}

              <InfoRow
                label={t("card.lastFour")}
                value={base.last_four_digits === "----" ? t("card.lastFourNA") : `•••• ${base.last_four_digits}`}
              />

              {base.payment_alias && (
                <InfoRow label={t("card.paymentAlias")} value={base.payment_alias} />
              )}
            </div>

            {/* Payment status */}
            {base.payment_status === "PENDING" ? (
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2">
                  {t("markPaid.question")}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleMarkPaid("FULLY_PAID")}
                    disabled={markingPaid}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white py-2.5 rounded-2xl font-black text-xs transition-all disabled:opacity-50 shadow-sm shadow-emerald-500/30"
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                    {markingPaid ? t("markPaid.marking") : t("markPaid.full")}
                  </button>
                  <button
                    onClick={() => handleMarkPaid("MINIMUM_PAID")}
                    disabled={markingPaid}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] text-white py-2.5 rounded-2xl font-black text-xs transition-all disabled:opacity-50 shadow-sm shadow-amber-400/30"
                  >
                    {t("markPaid.minimum")}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Status badge + savings chip in one row */}
                <div className="flex items-center gap-2 flex-wrap">
                  {{
                    MINIMUM_PAID: <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-black">⚠ {t("card.statusMinimum")}</span>,
                    FULLY_PAID:   <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black">✓ {t("card.statusPaid")}</span>,
                  }[base.payment_status as "MINIMUM_PAID" | "FULLY_PAID"]}

                  {savedInterest > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 font-black text-xs">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round">
                        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                      </svg>
                      {t("markPaid.savedChip", { amount: fmt(savedInterest, "ARS") })}
                    </span>
                  )}
                </div>

                {/* Actions row */}
                <div className="flex items-center gap-2 mt-2">
                  {base.payment_status === "MINIMUM_PAID" && (
                    <button
                      onClick={() => handleMarkPaid("FULLY_PAID")}
                      disabled={markingPaid}
                      className="flex-1 flex items-center justify-center gap-1.5 border border-emerald-200 text-emerald-600 hover:bg-emerald-50 active:scale-[0.98] py-2 rounded-2xl font-black text-xs transition-all disabled:opacity-50"
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                      {t("markPaid.markFull")}
                    </button>
                  )}
                  <button
                    onClick={() => handleMarkPaid("PENDING")}
                    disabled={markingPaid}
                    className="flex-1 flex items-center justify-center gap-1.5 border border-slate-200 text-slate-500 hover:border-red-200 hover:text-red-500 hover:bg-red-50 active:scale-[0.98] py-2 rounded-2xl font-black text-xs transition-all disabled:opacity-50"
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                      <path d="M3 3v5h5"/>
                    </svg>
                    {t("markPaid.undo")}
                  </button>
                </div>
              </div>
            )}

            {/* CTAs */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => openExternal(getPaymentLink(base.bank_name))}
                className="flex-1 bg-[#090957] hover:bg-[#0c0c7a] text-white py-3 rounded-2xl font-black text-sm shadow-lg shadow-[#090957]/25 active:scale-[0.98] transition-all"
              >
                {t("card.payAt", { bank: base.bank_name })} →
              </button>

              <button
                onClick={async () => {
                  const ok = await confirm({
                    title: t("card.deleteTitle"),
                    message: t("card.deleteMessage"),
                    confirmLabel: t("card.deleteConfirm"),
                  });
                  if (!ok) return;
                  await Promise.all(
                    cardGroup.map(t =>
                      apiFetch(`${API}/api/v1/statements/${t.id}`, { method: "DELETE" })
                    )
                  );
                  router.push("/");
                }}
                title={t("card.delete")}
                aria-label={t("card.delete")}
                className="w-11 h-11 flex items-center justify-center rounded-2xl bg-red-600 hover:bg-red-700 active:scale-95 text-white transition-all shadow-md shadow-red-600/30 flex-shrink-0"
              >
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  <path d="M10 11v6"/><path d="M14 11v6"/>
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* ── Consumos ── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t("card.consumptions")}</p>
            {consumptions.length > 0 && (
              <p className="text-[10px] font-black text-slate-400">{t("card.movements", { n: consumptions.length })}</p>
            )}
          </div>

          {loadingConsumptions ? (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm flex justify-center py-12">
              <div className="w-7 h-7 border-2 border-[#090957] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : consumptions.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center mb-4">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10 9 9 9 8 9"/>
                </svg>
              </div>
              <p className="text-slate-400 font-bold text-sm">{t("card.noConsumptions")}</p>
              <p className="text-slate-300 text-xs mt-1 max-w-xs">
                {t("card.noConsumptionsBody")}
              </p>
            </div>
          ) : (
            <ConsumptionsList consumptions={consumptions} />
          )}
        </div>

      </main>

      {/* ── Interest calculator modal ── */}
      {showCalcModal && (() => {
        const arsStmt = cardGroup.find(t => t.currency === "ARS") ?? cardGroup[0];
        if (!arsStmt.interest_rate_tna) return null;
        return (
          <InterestCalculatorModal
            tna={arsStmt.interest_rate_tna}
            amountDue={arsStmt.amount_due}
            currency={arsStmt.currency}
            onClose={() => setShowCalcModal(false)}
          />
        );
      })()}
    </div>
  );
}
