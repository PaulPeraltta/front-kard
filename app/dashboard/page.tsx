"use client";
import { useSession } from "next-auth/react";
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import { apiFetch } from "@/utils/apiFetch";
import { useT } from "@/context/LanguageContext";
import { getBankTheme } from "@/utils/bankColors";

const API = process.env.NEXT_PUBLIC_API_URL;

interface HistoryItem {
  statement_id: string;
  bank_name: string;
  card_franchise: string;
  last_four_digits: string;
  amount_due: number;
  currency: string;
  due_date: string;
  closing_date: string | null;
  payment_status: string;
  paid_at: string;
}

interface RawStatement {
  id: string;
  bank_name: string;
  amount_due: string;
  currency: string;
  due_date: string;
}

interface ChartBar {
  label: string;
  value: number;
  monthKey: string;
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(iso: string) {
  return new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function MonthlyBarChart({ bars }: { bars: ChartBar[] }) {
  const max = Math.max(...bars.map(b => b.value), 1);
  return (
    <div className="flex items-end gap-1.5 h-36 w-full">
      {bars.map(bar => (
        <div key={bar.monthKey} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
          <div
            className="w-full bg-[#090957] rounded-t-lg transition-all duration-700"
            style={{ height: `${Math.max((bar.value / max) * 100, 4)}%` }}
            title={new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(bar.value)}
          />
          <p className="text-[9px] text-slate-400 font-bold text-center leading-tight whitespace-nowrap overflow-hidden w-full" style={{ textOverflow: "ellipsis" }}>
            {bar.label}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const t = useT();

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [statements, setStatements] = useState<RawStatement[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartCurrency, setChartCurrency] = useState<string>("");

  const userId = (session?.user as { id?: string })?.id;

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    if (!userId) return;
    Promise.all([
      apiFetch(`${API}/api/v1/users/${userId}/payment-history`).then(r => r.ok ? r.json() : null),
      apiFetch(`${API}/api/v1/statements/user/${userId}`).then(r => r.ok ? r.json() : null),
    ]).then(([histData, stmtData]) => {
      if (histData) setHistory(histData.history ?? []);
      if (Array.isArray(stmtData)) setStatements(stmtData);
    }).finally(() => setLoading(false));
  }, [userId]);

  // Derive available currencies from all statements
  const currencies = useMemo(() => {
    const seen = new Set<string>();
    statements.forEach(s => seen.add(s.currency));
    return Array.from(seen).sort();
  }, [statements]);

  // Set default currency once data loads
  useEffect(() => {
    if (currencies.length > 0 && !chartCurrency) {
      setChartCurrency(currencies.includes("ARS") ? "ARS" : currencies[0]);
    }
  }, [currencies, chartCurrency]);

  // Build chart bars: last 12 months with data for selected currency
  const chartBars = useMemo<ChartBar[]>(() => {
    if (!chartCurrency) return [];

    const totals: Record<string, number> = {};
    statements
      .filter(s => s.currency === chartCurrency)
      .forEach(s => {
        const d = new Date(s.due_date + "T00:00:00");
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        totals[key] = (totals[key] ?? 0) + parseFloat(s.amount_due);
      });

    const sorted = Object.entries(totals)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12);

    return sorted.map(([key, value]) => {
      const [year, month] = key.split("-");
      const d = new Date(Number(year), Number(month) - 1, 1);
      const label = d.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
      return { label, value, monthKey: key };
    });
  }, [statements, chartCurrency]);

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AppHeader />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-400 font-bold">{t("common.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AppHeader />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-8 flex flex-col gap-8">

        <h1 className="text-3xl font-black text-slate-800">{t("dashboard.title")}</h1>

        {/* Spending chart */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
            <div>
              <h2 className="text-xl font-black text-slate-800">{t("dashboard.spendingChart")}</h2>
              <p className="text-slate-400 text-sm font-bold mt-0.5">{t("dashboard.spendingChartSubtitle")}</p>
            </div>

            {/* Currency tabs */}
            {currencies.length > 1 && (
              <div className="flex gap-1.5 flex-wrap">
                {currencies.map(cur => (
                  <button
                    key={cur}
                    onClick={() => setChartCurrency(cur)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                      chartCurrency === cur
                        ? "bg-[#090957] text-white"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            )}
          </div>

          {chartBars.length === 0 ? (
            <p className="text-slate-400 text-sm font-bold text-center py-10">{t("dashboard.noChartData")}</p>
          ) : (
            <MonthlyBarChart bars={chartBars} />
          )}
        </section>

        {/* Payment history */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-black text-slate-800">{t("dashboard.paymentHistory")}</h2>
            <p className="text-slate-400 text-sm font-bold mt-0.5">{t("dashboard.paymentHistorySubtitle")}</p>
          </div>

          {history.length === 0 ? (
            <p className="text-slate-400 text-sm font-bold text-center py-10">{t("dashboard.noHistory")}</p>
          ) : (
            <div className="flex flex-col divide-y divide-slate-100">
              {history.map(item => {
                const theme = getBankTheme(item.bank_name);
                const isFull = item.payment_status === "FULLY_PAID";
                return (
                  <div key={item.statement_id} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                    {/* Color dot */}
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 bg-gradient-to-br ${theme.gradient}`} />

                    {/* Bank + card info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-800 font-black text-sm leading-tight truncate">
                        {item.bank_name}
                        {item.last_four_digits !== "----" && (
                          <span className="text-slate-400 font-bold ml-1.5">···· {item.last_four_digits}</span>
                        )}
                      </p>
                      <p className="text-slate-400 text-xs font-bold mt-0.5">
                        {t("dashboard.dueDate", { date: formatDate(item.due_date) })}
                      </p>
                    </div>

                    {/* Amount */}
                    <div className="text-right flex-shrink-0">
                      <p className="text-slate-800 font-black text-sm">
                        {formatMoney(item.amount_due, item.currency)}
                      </p>
                      <p className="text-slate-400 text-xs font-bold mt-0.5">
                        {t("dashboard.paidOn", { date: formatDate(item.paid_at) })}
                      </p>
                    </div>

                    {/* Status badge */}
                    <span className={`flex-shrink-0 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full ${
                      isFull
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-700"
                    }`}>
                      {isFull ? t("dashboard.statusFull") : t("dashboard.statusMinimum")}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
