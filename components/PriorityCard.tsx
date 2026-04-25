"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { getBankTheme } from "@/utils/bankColors";
import { getPaymentLink } from "@/utils/bankLinks";
import FranchiseLogo from "./FranchiseLogo";
import BankLogo from "./BankLogo";
import { Statement } from "./StatementCard";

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

const getDaysUntilDue = (dueDateStr: string) => {
  const due = new Date(dueDateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((due.getTime() - today.getTime()) / (1000 * 3600 * 24));
};

export default function PriorityCard({ tarjetas }: PriorityCardProps) {
  const router = useRouter();
  const base = tarjetas[0];
  const theme = getBankTheme(base.bank_name);
  const days = getDaysUntilDue(base.due_date);

  const urgencyBadge =
    days < -1  ? { text: `Venció hace ${Math.abs(days)} días`, cls: "bg-red-600 text-white" } :
    days === -1 ? { text: "Venció ayer",                       cls: "bg-red-600 text-white" } :
    days === 0  ? { text: "¡Vence hoy!",                       cls: "bg-red-500 text-white" } :
    days === 1  ? { text: "Vence mañana",                      cls: "bg-orange-500 text-white" } :
    days <= 5   ? { text: `Pagá antes de ${days} días`,        cls: "bg-amber-400 text-amber-900" } :
                  { text: `Faltan ${days} días`,               cls: "bg-slate-100 text-slate-500" };

  const dueLabel = new Date(base.due_date + "T00:00:00").toLocaleDateString("es-AR", {
    day: "numeric", month: "long", year: "numeric",
  });

  // Próximo cierre ≈ closing_date + 30 days (or due_date + 30 if no closing)
  const anchorDate = base.closing_date
    ? new Date(base.closing_date + "T00:00:00")
    : new Date(base.due_date + "T00:00:00");
  const nextClosing = new Date(anchorDate);
  nextClosing.setDate(nextClosing.getDate() + 30);
  const nextClosingLabel = nextClosing.toLocaleDateString("es-AR", {
    day: "numeric", month: "long",
  });

  return (
    <div className="flex flex-col sm:flex-row gap-6 items-start">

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
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-7 pt-6">
            <BankLogo bankName={base.bank_name} size={48} />
            <FranchiseLogo franchise={base.card_franchise} className="h-7 w-auto" light />
          </div>

          {/* Row 2: Chip */}
          <div className="absolute" style={{ top: "36%", left: "1.75rem" }}>
            <img src="/chip.png" alt="chip" className="h-14 w-auto object-contain" />
          </div>

          {/* Row 3: Card number */}
          <div className="absolute bottom-0 left-0 right-0 px-7 pb-6">
            <p className="font-mono text-white/80 tracking-[0.2em] text-base font-semibold">
              {base.last_four_digits === "----"
                ? "•••• •••• •••• ────"
                : `•••• •••• •••• ${base.last_four_digits}`}
            </p>
            {base.payment_alias && (
              <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1 truncate">
                {base.payment_alias}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Details ── */}
      <div className="flex-1 flex flex-col justify-between py-1 gap-4">

        {/* Bank + urgency */}
        <div>
          <span className={`inline-block text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full mb-3 ${urgencyBadge.cls}`}>
            {urgencyBadge.text}
          </span>
          <p className="text-slate-800 font-black text-2xl leading-tight">{base.bank_name}</p>
          <p className="text-slate-400 text-sm font-bold mt-0.5">{base.card_franchise}</p>
        </div>

        {/* Amount */}
        <div>
          <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-1">Total a pagar</p>
          <div className="space-y-0.5">
            {tarjetas.map(t => (
              <p key={t.id} className="text-slate-800 font-black text-3xl leading-tight">
                {formatMoney(t.amount_due, t.currency)}
              </p>
            ))}
          </div>
        </div>

        {/* Dates */}
        <div className="flex gap-6">
          <div>
            <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">Vencimiento</p>
            <p className="text-slate-700 font-bold text-sm capitalize">{dueLabel}</p>
          </div>
          <div>
            <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mb-0.5">Próximo cierre</p>
            <p className="text-slate-500 font-bold text-sm capitalize">{nextClosingLabel}</p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => router.push(`/card/${base.id}`)}
            className="flex-1 py-2.5 text-sm font-bold text-slate-600 bg-white border-2 border-slate-200 hover:bg-slate-50 rounded-2xl transition-all"
          >
            Ver detalle
          </button>
          <button
            onClick={() => window.open(getPaymentLink(base.bank_name), "_blank", "noopener,noreferrer")}
            className="flex-1 py-2.5 text-sm font-black text-white bg-[#090957] hover:bg-[#0c0c7a] rounded-2xl transition-all shadow-lg shadow-[#090957]/25 active:scale-[0.98]"
          >
            Ir a pagar →
          </button>
        </div>
      </div>

    </div>
  );
}
