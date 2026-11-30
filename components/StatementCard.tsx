"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { getBankTheme } from "@/utils/bankColors";
import { getPaymentLink } from "@/utils/bankLinks";
import { getUrgencyBadge } from "@/utils/urgency";
import FranchiseLogo from "./FranchiseLogo";
import BankLogo from "./BankLogo";
import { useT } from "@/context/LanguageContext";

export interface Statement {
  id: string;
  bank_name: string;
  card_franchise: string;
  last_four_digits: string;
  amount_due: string;
  currency: string;
  due_date: string;
  closing_date?: string;
  next_closing_date?: string;
  minimum_payment?: string;
  interest_rate_tna?: string;
  payment_alias?: string;
  payment_status: "PENDING" | "MINIMUM_PAID" | "FULLY_PAID";
  paid_at?: string;
  is_archived: boolean;
}

interface StatementCardProps {
  tarjetas: Statement[];
  onDelete: (id: string) => void;
}

const formatMoney = (amount: string | number, currency: string) => {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(n)) return `${currency} ${amount}`;
  return `${currency} ${new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)}`;
};

export default function StatementCard({ tarjetas, onDelete }: StatementCardProps) {
  const router = useRouter();
  const t = useT();
  const base = tarjetas[0];
  const theme = getBankTheme(base.bank_name);
  const urgency = base.payment_status === "PENDING" ? getUrgencyBadge(base.due_date) : null;

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    tarjetas.forEach(t => onDelete(t.id));
  };

  const handlePagar = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(getPaymentLink(base.bank_name), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex flex-col gap-2">

      {/* ── Card body — clickable → detalle ── */}
      <div
        onClick={() => router.push(`/card/${base.id}`)}
        className={`relative w-full rounded-[1.4rem] bg-gradient-to-br ${theme.gradient} overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer`}
        style={{ aspectRatio: "85.6 / 54" }}
      >
        {/* Gloss */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/10 pointer-events-none" />
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        {/* Row 1: Bank logo + Franchise */}
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-4">
          <BankLogo bankName={base.bank_name} size={34} />
          <FranchiseLogo franchise={base.card_franchise} className="h-5 w-auto" light />
        </div>

        {/* Row 2: Chip */}
        <div className="absolute" style={{ top: "32%", left: "1.25rem" }}>
          <img src="/chip.png" alt="chip" className="h-12 w-auto object-contain" />
        </div>

        {/* Row 3: Card number + alias */}
        <div className="absolute" style={{ top: "54%", left: "1.25rem", right: "1.25rem" }}>
          <p className="font-mono text-white/90 tracking-[0.2em] text-sm font-semibold drop-shadow">
            {base.last_four_digits === "----"
              ? "•••• •••• •••• ––––"
              : `•••• •••• •••• ${base.last_four_digits}`}
          </p>
          {base.payment_alias && (
            <p className="text-white/50 text-[9px] font-bold uppercase tracking-widest mt-1 truncate">
              {base.payment_alias}
            </p>
          )}
        </div>

        {/* Row 4 (bottom): Amounts | Urgency badge */}
        <div className="absolute bottom-0 left-0 right-0 px-5 pb-4 pt-2 flex items-end justify-between">
          <div>
            {tarjetas.map(t => (
              <p key={t.id} className="text-white font-black leading-tight drop-shadow"
                style={{ fontSize: tarjetas.length > 1 ? "0.85rem" : "1.05rem" }}>
                {formatMoney(t.amount_due, t.currency)}
              </p>
            ))}
          </div>
          <div className="text-right">
            {urgency ? (
              <span className={`text-[9px] font-black px-2.5 py-1 rounded-full tracking-wide ${urgency.cls}`}>
                {t(urgency.labelKey, urgency.vars)}
              </span>
            ) : (
              <>
                <p className="text-white/50 text-[8px] uppercase font-bold tracking-widest">{t("statementCard.dueLabel")}</p>
                <p className="text-white text-[11px] font-bold">{base.due_date}</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Action buttons ── */}
      <div className="flex gap-2">
        <button
          onClick={() => router.push(`/card/${base.id}`)}
          className="flex-1 text-xs font-bold py-2.5 rounded-xl border transition-colors bg-white text-slate-700 hover:bg-slate-50 border-slate-200 shadow-sm"
        >
          {t("statementCard.viewDetail")}
        </button>
        <button
          onClick={handlePagar}
          className="flex-1 text-xs font-bold py-2.5 rounded-xl transition-all bg-[#090957] hover:bg-[#0c0c7a] text-white active:scale-95 shadow-sm shadow-[#090957]/30"
        >
          {t("statementCard.pay")}
        </button>
        <button
          onClick={handleDelete}
          aria-label={t("card.delete")}
          className="px-3 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white transition-all duration-150 active:scale-95 shadow-sm shadow-red-500/30"
          title={t("card.delete")}
        >
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </button>
      </div>

    </div>
  );
}
