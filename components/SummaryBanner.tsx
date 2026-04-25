import React from "react";

interface SummaryBannerProps {
  totals: Record<string, number>;
  count: number;
}

const formatTotal = (amount: number, currency: string) =>
  `${currency} ${new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;

// Accent color per currency slot (cycles for exotic currencies)
const SLOT_COLORS = ["#5ce1e6", "#8c52ff", "#FBC83A", "#ffffff"];

export default function SummaryBanner({ totals, count }: SummaryBannerProps) {
  const entries = Object.entries(totals);

  return (
    <div className="relative rounded-[1.75rem] overflow-hidden shadow-2xl">
      {/* Background */}
      <div className="absolute inset-0 bg-[#090957]" />
      <div className="absolute inset-0 bg-gradient-to-br from-[#8c52ff]/30 via-transparent to-[#5ce1e6]/20" />
      {/* Decorative blobs */}
      <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-[#8c52ff]/20 blur-3xl" />
      <div className="absolute -bottom-12 -left-12 w-44 h-44 rounded-full bg-[#5ce1e6]/15 blur-2xl" />

      <div className="relative px-8 py-7">
        {/* Top row */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[#5ce1e6] text-[10px] font-black uppercase tracking-widest mb-1">
              Resumen de billetera
            </p>
            <h2 className="text-white text-2xl font-black leading-none">
              Saldo Consolidado
            </h2>
          </div>
          <div className="flex items-center gap-2 bg-white/10 border border-white/20 px-4 py-2 rounded-2xl">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FBC83A" strokeWidth="2.5" strokeLinecap="round">
              <rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>
            </svg>
            <span className="text-white/80 text-xs font-bold">
              {count} {count === 1 ? "tarjeta" : "tarjetas"}
            </span>
          </div>
        </div>

        {/* Totals grid */}
        <div className={`grid gap-4 ${entries.length === 1 ? "grid-cols-1 max-w-xs" : entries.length === 2 ? "grid-cols-2" : "grid-cols-2 md:grid-cols-3"}`}>
          {entries.map(([currency, amount], i) => {
            const accent = SLOT_COLORS[i % SLOT_COLORS.length];
            return (
              <div
                key={currency}
                className="bg-white/8 border border-white/15 rounded-2xl px-5 py-4 backdrop-blur-sm"
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: accent }}
                  />
                  <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: accent }}>
                    {currency}
                  </p>
                </div>
                <p className="text-white font-black text-2xl leading-none tracking-tight">
                  {formatTotal(amount, currency)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
