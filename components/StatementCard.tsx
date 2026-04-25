"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { getBankTheme } from "@/utils/bankColors";
import { getPaymentLink } from "@/utils/bankLinks";
import FranchiseLogo from "./FranchiseLogo";
import BankLogo from "./BankLogo";

export interface Statement {
  id: string;
  bank_name: string;
  card_franchise: string;
  last_four_digits: string;
  amount_due: string;
  currency: string;
  due_date: string;
  closing_date?: string;
  minimum_payment?: string;
  interest_rate_tna?: string;
  payment_alias?: string;
  payment_status: "PENDING" | "MINIMUM_PAID" | "FULLY_PAID";
  is_archived: boolean;
}

interface StatementCardProps {
  tarjetas: Statement[];
  onDelete: (id: string) => void;
}

// Returns symbol+number only, e.g. "$1.234,56" or "R$1.234,56"
const formatSymbol = (amount: string | number, currency: string) => {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(n)) return String(amount);
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
};

// Returns "ARS $1.234,56" — ISO code + local symbol + number
const formatMoney = (amount: string | number, currency: string) =>
  `${currency} ${formatSymbol(amount, currency)}`;

const closingAlert = (fechaCierre: string | undefined) => {
  if (!fechaCierre) return null;
  const cierre = new Date(fechaCierre + "T00:00:00");
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  cierre.setHours(0, 0, 0, 0);
  const dias = Math.ceil((cierre.getTime() - hoy.getTime()) / (1000 * 3600 * 24));
  if (dias === 0) return "Cierra HOY";
  if (dias === 1) return "Cierra mañana";
  if (dias <= 5)  return `Cierra en ${dias} días`;
  return null;
};


export default function StatementCard({ tarjetas, onDelete }: StatementCardProps) {
  const router = useRouter();
  const base = tarjetas[0];
  const theme = getBankTheme(base.bank_name);
  const alerta = closingAlert(base.closing_date);
  const conMinimo = tarjetas.find(t => t.minimum_payment && parseFloat(t.minimum_payment) > 0) || base;

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    tarjetas.forEach(t => onDelete(t.id));
  };

  const handlePagar = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(getPaymentLink(base.bank_name), "_blank", "noopener,noreferrer");
  };

  const handleVerDetalle = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/card/${base.id}`);
  };

  return (
    <div className="group flex flex-col gap-2">

      {/* ── Card body (credit-card proportions) ── */}
      <div
        className={`relative w-full rounded-[1.4rem] bg-gradient-to-br ${theme.gradient} overflow-hidden shadow-lg group-hover:shadow-2xl group-hover:-translate-y-1 transition-all duration-300`}
        style={{ aspectRatio: "85.6 / 54" }}
      >
        {/* Gloss overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/10 pointer-events-none" />

        {/* Subtle circular glow top-right */}
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        {/* Delete button */}
        <button
          onClick={handleDelete}
          className="absolute top-3 right-3 bg-black/20 hover:bg-black/50 text-white/70 hover:text-white w-7 h-7 rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-all z-10"
          title="Eliminar"
        >
          ✕
        </button>

        {/* ── Row 1: Bank logo + name | Franchise logo ── */}
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-4">
          <BankLogo bankName={base.bank_name} size={34} />
          <FranchiseLogo
            franchise={base.card_franchise}
            className="h-5 w-auto"
            light
          />
        </div>

        {/* ── Row 2: Chip + closing alert ── */}
        <div className="absolute flex items-center gap-3" style={{ top: "32%", left: "1.25rem" }}>
          <img src="/chip.png" alt="chip" className="h-12 w-auto object-contain" />
          {alerta && (
            <span className="text-[9px] font-bold text-white/80 bg-black/20 px-2 py-0.5 rounded-full border border-white/20 tracking-wide">
              {alerta}
            </span>
          )}
        </div>

        {/* ── Row 3: Card number + alias ── */}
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

        {/* ── Row 4 (bottom): Balances | Vencimiento + Mínimo ── */}
        <div className="absolute bottom-0 left-0 right-0 px-5 pb-4 pt-2 flex items-end justify-between">

          {/* Amounts */}
          <div>
            {tarjetas.map(t => (
              <p key={t.id} className="text-white font-black leading-tight drop-shadow" style={{ fontSize: tarjetas.length > 1 ? "0.85rem" : "1.05rem" }}>
                {formatMoney(t.amount_due, t.currency)}
              </p>
            ))}
          </div>

          {/* Vencimiento + Mínimo */}
          <div className="text-right">
            <p className="text-white/50 text-[8px] uppercase font-bold tracking-widest">Vence</p>
            <p className="text-white text-[11px] font-bold">{base.due_date}</p>
            {/* {conMinimo.minimum_payment && parseFloat(conMinimo.minimum_payment) > 0 && (
              <>
                <p className="text-white/50 text-[8px] uppercase font-bold tracking-widest mt-1">Mín.</p>
                <p className="text-white/80 text-[10px] font-semibold">
                  {formatMoney(conMinimo.minimum_payment, conMinimo.currency)}
                </p>
              </>
            )} */}
          </div>
        </div>
      </div>

      {/* ── Action buttons (below the card) ── */}
      <div className="flex gap-2">
        <button
          onClick={handleVerDetalle}
          className={`flex-1 text-xs font-bold py-2.5 rounded-xl border transition-colors bg-white text-slate-700 hover:bg-slate-50 border-slate-200 shadow-sm`}
        >
          Ver detalle
        </button>
        <button
          onClick={handlePagar}
          className="flex-1 text-xs font-bold py-2.5 rounded-xl transition-all bg-[#090957] hover:bg-[#0c0c7a] text-white active:scale-95 shadow-sm shadow-[#090957]/30"
        >
          Ir a pagar
        </button>
      </div>

    </div>
  );
}
