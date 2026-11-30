"use client";

import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import StatementCard, { Statement } from "@/components/StatementCard";
import AppHeader from "@/components/AppHeader";
import { useStatements } from "@/hooks/useStatements";
import { useT } from "@/context/LanguageContext";

type SortKey = "deuda_desc" | "deuda_asc" | "vencimiento" | "banco";

function groupCards(tarjetas: Statement[]): Statement[][] {
  const map = new Map<string, Statement[]>();
  for (const t of tarjetas) {
    const key = `${t.bank_name}|${t.last_four_digits}|${t.due_date}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  }
  return Array.from(map.values());
}

export default function CardsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const t = useT();
  const { userId, setUserId, setUserEmail, tarjetas, buscarTarjetas, eliminarTarjeta } = useStatements();

  const [search, setSearch]       = useState("");
  const [sort, setSort]           = useState<SortKey>("vencimiento");
  const [bankFilter, setBankFilter] = useState<string>("Todos");

  useEffect(() => {
    if (session?.user?.id)    setUserId(session.user.id);
    if (session?.user?.email) setUserEmail(session.user.email);
  }, [session]);

  useEffect(() => {
    if (userId) buscarTarjetas();
  }, [userId]);

  const { banks, totals } = useMemo(() => {
    const set = new Set(tarjetas.map(t => t.bank_name));
    const t = tarjetas.reduce((acc, s) => {
      const cur = s.currency || "ARS";
      acc[cur] = (acc[cur] || 0) + (parseFloat(s.amount_due) || 0);
      return acc;
    }, {} as Record<string, number>);
    return { banks: ["Todos", ...Array.from(set).sort()], totals: t };
  }, [tarjetas]);

  const groups = useMemo(() => {
    let all = groupCards(tarjetas);

    // Bank filter
    if (bankFilter !== "Todos") {
      all = all.filter(g => g[0].bank_name === bankFilter);
    }

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      all = all.filter(g =>
        g[0].bank_name.toLowerCase().includes(q) ||
        g[0].last_four_digits.includes(q) ||
        (g[0].payment_alias ?? "").toLowerCase().includes(q)
      );
    }

    // Sort
    all = [...all].sort((a, b) => {
      const totalA = a.reduce((s, t) => s + parseFloat(t.amount_due || "0"), 0);
      const totalB = b.reduce((s, t) => s + parseFloat(t.amount_due || "0"), 0);
      if (sort === "deuda_desc") return totalB - totalA;
      if (sort === "deuda_asc")  return totalA - totalB;
      if (sort === "banco")      return a[0].bank_name.localeCompare(b[0].bank_name);
      // vencimiento: closest first
      return new Date(a[0].due_date).getTime() - new Date(b[0].due_date).getTime();
    });

    return all;
  }, [tarjetas, search, sort, bankFilter]);

  const SORT_OPTIONS: { key: SortKey; labelKey: string }[] = [
    { key: "vencimiento", labelKey: "cards.sortDueDate" },
    { key: "deuda_desc",  labelKey: "cards.sortDebtDesc" },
    { key: "deuda_asc",   labelKey: "cards.sortDebtAsc" },
    { key: "banco",       labelKey: "cards.sortBank" },
  ];

  return (
    <div className="min-h-screen bg-slate-50">

      <AppHeader />

      {/* ── Content ── */}
      <main className="max-w-6xl mx-auto px-6 md:px-12 py-10">

        {/* Title */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">{t("cards.title")}</h1>
            <p className="text-slate-400 text-sm mt-1">
              {groups.length === 0 ? t("cards.noResults") : `${groups.length} ${groups.length === 1 ? t("cards.count_one") : t("cards.count_other")}`}
            </p>
          </div>
        </div>

        {/* ── Controls ── */}
        <div className="space-y-3 mb-8">

          {/* Search */}
          <div className="relative">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <label htmlFor="cards-search" className="sr-only">{t("cards.searchPlaceholder")}</label>
            <input
              id="cards-search"
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t("cards.searchPlaceholder")}
              className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 bg-white text-slate-800 text-sm font-medium placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-[#090957]/20 focus:border-[#090957] transition-all"
            />
          </div>

          {/* Sort */}
          <div className="flex flex-wrap gap-2">
            {SORT_OPTIONS.map(opt => (
              <button
                key={opt.key}
                onClick={() => setSort(opt.key)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  sort === opt.key
                    ? "bg-[#090957] text-white shadow-md shadow-[#090957]/25"
                    : "bg-white border border-slate-200 text-slate-500 hover:border-[#090957]/30 hover:text-[#090957]"
                }`}
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>

          {/* Bank filter chips */}
          {banks.length > 2 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {banks.map(b => (
                <button
                  key={b}
                  onClick={() => setBankFilter(b)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex-shrink-0 ${
                    bankFilter === b
                      ? "bg-[#5ce1e6] text-[#090957]"
                      : "bg-white border border-slate-200 text-slate-500 hover:border-slate-300"
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Grid ── */}
        {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round">
                <rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>
              </svg>
            </div>
            <p className="text-slate-400 font-bold text-sm">{t("cards.empty")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {groups.map(grupo => (
              <StatementCard key={grupo[0].id} tarjetas={grupo} onDelete={eliminarTarjeta} />
            ))}
          </div>
        )}

      </main>
    </div>
  );
}
