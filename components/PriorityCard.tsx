"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { getBankTheme } from "@/utils/bankColors";
import { getPaymentLink } from "@/utils/bankLinks";
import { openExternal } from "@/utils/openExternal";
import { getUrgencyBadge } from "@/utils/urgency";
import FranchiseLogo from "./FranchiseLogo";
import BankLogo from "./BankLogo";
import { Statement } from "./StatementCard";
import { useT } from "@/context/LanguageContext";
import { fmtDate, fmtDateObj } from "@/utils/formatDate";

interface PriorityCardProps {
  tarjetas: Statement[];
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


export default function PriorityCard({ tarjetas }: PriorityCardProps) {
  const router = useRouter();
  const t = useT();
  const base = tarjetas[0];
  const theme = getBankTheme(base.bank_name);
  const urgencyBadge = getUrgencyBadge(base.due_date);

  const dueLabel = fmtDate(base.due_date);

  // Próximo cierre: use real date from PDF, fall back to closing_date + 30d
  let nextClosing: Date;
  let nextClosingIsReal = false;
  if (base.next_closing_date) {
    nextClosing = new Date(base.next_closing_date + "T00:00:00");
    nextClosingIsReal = true;
  } else {
    const anchor = base.closing_date ?? base.due_date;
    nextClosing = new Date(anchor + "T00:00:00");
    nextClosing.setDate(nextClosing.getDate() + 30);
  }
  const nextClosingLabel = fmtDateObj(nextClosing, { day: "numeric", month: "long" });

  return (
    <div className="flex flex-col sm:flex-row gap-6 items-center">

      {/* ── Credit card visual ── */}
      <div className="w-full sm:w-[46%] flex-shrink-0">
        <div
          className={`relative w-full rounded-[1.4rem] bg-gradient-to-br ${theme.gradient} overflow-hidden shadow-lg`}
          style={{ aspectRatio: "85.6 / 54" }}
        >
          {/* Gloss */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/10 pointer-events-none" />
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />

          {/* Row 1: Bank logo + Franchise */}
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 pt-4 sm:px-7 sm:pt-6">
            <BankLogo bankName={base.bank_name} size={36} />
            <FranchiseLogo franchise={base.card_franchise} className="h-5 w-auto sm:h-7" light />
          </div>

          {/* Row 2: Chip */}
          <div className="absolute left-4 sm:left-7" style={{ top: "36%" }}>
            <img src="/chip.png" alt="chip" className="h-9 w-auto sm:h-14 object-contain" />
          </div>

          {/* Row 3: Card number */}
          <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 sm:px-7 sm:pb-6">
            <p className="font-mono text-white/80 tracking-[0.1em] sm:tracking-[0.2em] text-xs sm:text-base font-semibold">
              {base.last_four_digits === "----"
                ? "•••• •••• •••• ────"
                : `•••• •••• •••• ${base.last_four_digits}`}
            </p>
            {base.payment_alias && (
              <p className="text-white/40 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mt-0.5 truncate">
                {base.payment_alias}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Details ── */}
      <div className="w-full flex-1 flex flex-col justify-between py-1 gap-4">

        {/* Bank + urgency */}
        <div>
          <span className={`inline-block text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full mb-3 ${urgencyBadge.cls}`}>
            {t(urgencyBadge.labelKey, urgencyBadge.vars)}
          </span>
          <p className="text-slate-800 font-black text-xl sm:text-2xl leading-tight">{base.bank_name}</p>
          <p className="text-slate-400 text-sm font-bold mt-0.5">{base.card_franchise}</p>
        </div>

        {/* Amount */}
        <div>
          <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-1">{t("card.totalDue")}</p>
          <div className="space-y-0.5">
            {tarjetas.map(t => (
              <p key={t.id} className="text-slate-800 font-black text-2xl sm:text-3xl leading-tight">
                {formatMoney(t.amount_due, t.currency)}
              </p>
            ))}
          </div>
        </div>

        {/* Dates */}
        <div className="flex gap-6">
          <div>
            <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">{t("card.dueDate")}</p>
            <p className="text-slate-700 font-bold text-sm">{dueLabel}</p>
          </div>
          <div>
            <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">{t("card.nextClosing")}</p>
            <p className="text-slate-500 font-bold text-sm">
              {!nextClosingIsReal && <span className="text-slate-300 mr-0.5">~</span>}
              {nextClosingLabel}
            </p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => router.push(`/card/${base.id}`)}
            className="flex-1 py-2.5 text-sm font-bold text-slate-600 bg-white border-2 border-slate-200 hover:bg-slate-50 rounded-2xl transition-all"
          >
            {t("statementCard.viewDetail")}
          </button>
          <button
            onClick={() => openExternal(getPaymentLink(base.bank_name))}
            className="flex-1 py-2.5 text-sm font-black text-white bg-[#090957] hover:bg-[#0c0c7a] rounded-2xl transition-all shadow-lg shadow-[#090957]/25 active:scale-[0.98]"
          >
            {t("statementCard.pay")} →
          </button>
        </div>
      </div>

    </div>
  );
}
