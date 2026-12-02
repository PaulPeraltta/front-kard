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

interface SavingsData {
  total_saved: number;
  currency: string;
  count: number;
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
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(iso: string) {
  return new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const BAR_MAX_PX = 120;

function MonthlyBarChart({ bars }: { bars: ChartBar[] }) {
  const max = Math.max(...bars.map(b => b.value), 1);
  return (
    <div className="flex gap-1.5 w-full">
      {bars.map(bar => {
        const barH = Math.max((bar.value / max) * BAR_MAX_PX, 4);
        return (
          <div key={bar.monthKey} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
            <div className="w-full flex items-end" style={{ height: `${BAR_MAX_PX}px` }}>
              <div
                className="w-full bg-navy rounded-t-lg transition-all duration-700"
                style={{ height: `${barH}px` }}
                title={new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(bar.value)}
              />
            </div>
            <p
              className="text-xs text-text-secondary font-bold text-center leading-tight whitespace-nowrap overflow-hidden w-full"
              style={{ textOverflow: "ellipsis" }}
            >
              {bar.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const t = useT();

  const [mounted, setMounted] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [statements, setStatements] = useState<RawStatement[]>([]);
  const [savings, setSavings] = useState<SavingsData | null>(null);
  const [fetching, setFetching] = useState(false);
  const [chartCurrency, setChartCurrency] = useState<string>("");

  const userId = (session?.user as { id?: string })?.id;

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    if (!userId) return;
    setFetching(true);

    const safe = (p: Promise<Response>) =>
      p.then(r => r.ok ? r.json() : null).catch(() => null);

    Promise.allSettled([
      safe(apiFetch(`${API}/api/v1/users/${userId}/payment-history`)),
      safe(apiFetch(`${API}/api/v1/statements/user/${userId}`)),
      safe(apiFetch(`${API}/api/v1/users/${userId}/savings`)),
    ]).then(([hist, stmts, sav]) => {
      const histData = hist.status  === "fulfilled" ? hist.value  : null;
      const stmtData = stmts.status === "fulfilled" ? stmts.value : null;
      const savData  = sav.status   === "fulfilled" ? sav.value   : null;
      if (histData) setHistory(histData.history ?? []);
      if (Array.isArray(stmtData)) setStatements(stmtData);
      if (savData)  setSavings(savData);
    }).finally(() => setFetching(false));
  }, [userId]);

  const currencies = useMemo(() => {
    const seen = new Set<string>();
    statements.forEach(s => seen.add(s.currency));
    return Array.from(seen).sort();
  }, [statements]);

  useEffect(() => {
    if (currencies.length > 0 && !chartCurrency) {
      setChartCurrency(currencies.includes("ARS") ? "ARS" : currencies[0]);
    }
  }, [currencies, chartCurrency]);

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
    const sorted = Object.entries(totals).sort(([a], [b]) => a.localeCompare(b)).slice(-12);
    return sorted.map(([key, value]) => {
      const [year, month] = key.split("-");
      const d = new Date(Number(year), Number(month) - 1, 1);
      const label = d.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
      return { label, value, monthKey: key };
    });
  }, [statements, chartCurrency]);

  if (!mounted || status === "loading" || fetching) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AppHeader />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-text-secondary font-bold">{t("common.loading")}</p>
        </div>
      </div>
    );
  }

  const hasSavings = savings && savings.total_saved > 0;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AppHeader />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-8 flex flex-col gap-8">

        <h1 className="text-3xl font-black text-slate-800">{t("dashboard.title")}</h1>

        {/* ── Savings hero ── */}
        <section className="relative overflow-hidden rounded-3xl bg-navy p-6 md:p-8">
          {/* Glow */}
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-cyan/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-cyan/8 blur-2xl pointer-events-none" />

          <div className="relative flex items-center gap-4 md:gap-6">
            {/* Icon */}
            <div className="w-14 h-14 rounded-2xl bg-cyan/15 flex items-center justify-center flex-shrink-0">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-cyan" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black uppercase tracking-widest text-cyan/70 mb-1">
                {t("dashboard.savingsLabel")}
              </p>
              {hasSavings ? (
                <>
                  <p className="text-3xl md:text-4xl font-black text-white leading-none">
                    {formatMoney(savings!.total_saved, savings!.currency)}
                  </p>
                  <p className="text-text-secondary-navy text-sm font-bold mt-2 leading-snug">
                    {t("dashboard.savingsSubtitle", { n: savings!.count })}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-black text-text-secondary-navy leading-none">
                    {t("dashboard.savingsEmpty")}
                  </p>
                  <p className="text-text-secondary-navy text-sm font-bold mt-2 leading-snug">
                    {t("dashboard.savingsEmptyHint")}
                  </p>
                </>
              )}
            </div>

            {/* Badge */}
            {hasSavings && (
              <div className="hidden sm:flex flex-col items-center gap-1 flex-shrink-0">
                <div className="w-12 h-12 rounded-2xl bg-emerald-400/20 flex items-center justify-center">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <p className="text-emerald-400 text-xs font-black uppercase tracking-widest text-center leading-tight">
                  {t("dashboard.savingsBadge")}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ── Spending chart ── */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
            <div>
              <h2 className="text-xl font-black text-slate-800">{t("dashboard.spendingChart")}</h2>
              <p className="text-text-secondary text-sm font-bold mt-0.5">{t("dashboard.spendingChartSubtitle")}</p>
            </div>
            {currencies.length > 1 && (
              <div className="flex gap-1.5 flex-wrap">
                {currencies.map(cur => (
                  <button
                    key={cur}
                    onClick={() => setChartCurrency(cur)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                      chartCurrency === cur
                        ? "bg-navy text-white"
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
            <p className="text-text-secondary text-sm font-bold text-center py-10">{t("dashboard.noChartData")}</p>
          ) : (
            <MonthlyBarChart bars={chartBars} />
          )}
        </section>

        {/* ── Payment history ── */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-black text-slate-800">{t("dashboard.paymentHistory")}</h2>
            <p className="text-text-secondary text-sm font-bold mt-0.5">{t("dashboard.paymentHistorySubtitle")}</p>
          </div>
          {history.length === 0 ? (
            <p className="text-text-secondary text-sm font-bold text-center py-10">{t("dashboard.noHistory")}</p>
          ) : (
            <div className="flex flex-col divide-y divide-slate-100">
              {history.map(item => {
                const theme = getBankTheme(item.bank_name);
                const isFull = item.payment_status === "FULLY_PAID";
                return (
                  <div key={item.statement_id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3">
                      {/* Colored dot */}
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-[5px] bg-gradient-to-br ${theme.gradient}`} />

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {/* Row 1: bank name + badge */}
                        <div className="flex items-center gap-2">
                          <p className="flex-1 min-w-0 text-slate-800 font-black text-sm leading-tight truncate">
                            {item.bank_name}
                            {item.last_four_digits !== "----" && (
                              <span className="text-text-secondary font-bold ml-1.5">···· {item.last_four_digits}</span>
                            )}
                          </p>
                          <span className={`flex-shrink-0 text-xs font-black uppercase tracking-widest px-2 py-0.5 rounded-full whitespace-nowrap ${
                            isFull ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          }`}>
                            {isFull ? t("dashboard.statusFull") : t("dashboard.statusMinimum")}
                          </span>
                        </div>

                        {/* Row 2: due date */}
                        <p className="text-text-secondary text-xs font-bold mt-1 leading-snug">
                          {t("dashboard.dueDate", { date: formatDate(item.due_date) })}
                        </p>

                        {/* Row 3: paid date + amount */}
                        <div className="flex items-baseline justify-between mt-0.5">
                          <p className="text-text-secondary text-xs font-bold leading-snug">
                            {t("dashboard.paidOn", { date: formatDate(item.paid_at) })}
                          </p>
                          <p className="flex-shrink-0 text-slate-800 font-black text-sm ml-3">
                            {formatMoney(item.amount_due, item.currency)}
                          </p>
                        </div>
                      </div>
                    </div>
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
