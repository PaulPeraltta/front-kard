"use client";
import React, { useState, useMemo } from "react";
import StatementCard, { Statement } from "./StatementCard";
import { getBankTheme } from "@/utils/bankColors";
import { getPaymentLink } from "@/utils/bankLinks";
import BankLogo from "./BankLogo";

interface BankSectionProps {
  bankName: string;
  cards: Statement[];
  subtotals: Record<string, number>;
  onDelete: (id: string) => void;
}

export default function BankSection({ bankName, cards, subtotals, onDelete }: BankSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const theme = getBankTheme(bankName);

  const groupedCards = useMemo(() => {
    const groups = cards.reduce((acc, card) => {
      const key = card.last_four_digits;
      if (!acc[key]) acc[key] = [];
      acc[key].push(card);
      return acc;
    }, {} as Record<string, Statement[]>);
    return Object.values(groups);
  }, [cards]);

  const cantidadPlasticos = groupedCards.length;

  const handleHomebanking = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(getPaymentLink(bankName), "_blank", "noopener,noreferrer");
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-300">

      {/* Top bar: primary Kard color with bank-color corner accent */}
      <div className="h-1.5 w-full bg-[#090957] relative">
        <div className={`absolute right-0 top-0 h-1.5 w-16 rounded-tl-full ${theme.accent}`} />
      </div>

      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex flex-col md:flex-row md:items-center justify-between p-6 md:p-8 hover:bg-slate-50 transition-colors text-left"
      >
        <div className="flex items-center gap-4">
          <BankLogo bankName={bankName} size={40} />

          <div>
            <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-none">
              {bankName}
            </h3>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">
              {cantidadPlasticos} {cantidadPlasticos === 1 ? "Tarjeta" : "Tarjetas"}
            </p>
          </div>

          <div className={`ml-2 transition-transform duration-300 text-slate-400 ${isOpen ? "rotate-180" : ""}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </div>
        </div>

        {/* Right: subtotals + homebanking button */}
        <div className="mt-4 md:mt-0 flex flex-wrap items-center gap-3 justify-end">
          {Object.entries(subtotals).map(([currency, amount]) => (
            <div key={currency} className={`px-4 py-2 rounded-xl border text-right ${theme.badge}`}>
              <p className="text-[9px] font-bold uppercase tracking-widest opacity-70 mb-0.5">
                Subtotal {currency}
              </p>
              <p className="text-lg font-mono font-bold">
                {new Intl.NumberFormat(undefined, {
                  style: "currency",
                  currency,
                  minimumFractionDigits: 0,
                }).format(amount)}
              </p>
            </div>
          ))}

          <button
            onClick={handleHomebanking}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#090957] hover:bg-[#0c0c7a] active:scale-95 text-white text-xs font-bold transition-all shadow-sm shadow-[#090957]/30 flex-shrink-0"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
            Ir al homebanking
          </button>
        </div>
      </button>

      {/* Cards grid */}
      {isOpen && (
        <div className="px-6 pb-8 pt-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-in fade-in slide-in-from-top-2 duration-300">
          {groupedCards.map(grupo => (
            <StatementCard key={grupo[0].id} tarjetas={grupo} onDelete={onDelete} />
          ))}
        </div>
      )}
    </section>
  );
}
