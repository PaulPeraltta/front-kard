"use client";

import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import BankSection from "../components/BankSection";
import AppHeader from "../components/AppHeader";
import PriorityCard from "../components/PriorityCard";
import UploadButton from "../components/UploadButton";
import UploadModal from "../components/UploadModal";
import { type Toast } from "../components/ToastContainer";
import { useStatements } from "../hooks/useStatements";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useT } from "../context/LanguageContext";
import { usePlan } from "../context/PlanContext";
import { useProUpgrade } from "../context/ProUpgradeContext";
import { fmtDateObj } from "../utils/formatDate";
import { apiFetch } from "../utils/apiFetch";

const BACKEND = process.env.NEXT_PUBLIC_API_URL;

type TotalsByCurrency = Record<string, number>;

// ── Notification subheader ─────────────────────────────────────────────────────

function NotifSubheader({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  // Freeze the list at mount — onDismiss changes the parent array which would
  // re-trigger the effect and cut short each notification's 5-second window.
  const stable = useRef(toasts);

  const [idx, setIdx]          = useState(0);
  const [barVisible, setBar]   = useState(false);
  const [textVisible, setText] = useState(true);

  const current = stable.current[idx];

  // Enter: expand bar on mount
  useEffect(() => {
    const t = requestAnimationFrame(() => setBar(true));
    return () => cancelAnimationFrame(t);
  }, []);

  // Auto-cycle every 5 seconds — depends only on idx so each notification
  // always gets its full 5 seconds regardless of parent state changes.
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => {
      if (idx < stable.current.length - 1) {
        // Dismiss current, then fade text and advance
        onDismiss(current.id);
        setText(false);
        setTimeout(() => {
          setIdx(i => i + 1);
          setText(true);
        }, 200);
      } else {
        // Last one: animate bar out first, then dismiss so parent doesn't
        // unmount us mid-animation
        setBar(false);
        setTimeout(() => onDismiss(current.id), 350);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!current) return null;

  const style = {
    ALERTA:          { bar: "bg-red-600",    fg: "text-white",     sub: "text-white/70"  },
    IMPORTED:        { bar: "bg-blue-600",   fg: "text-white",     sub: "text-white/60"  },
    MANUAL_REQUIRED: { bar: "bg-amber-400",  fg: "text-amber-950", sub: "text-amber-800" },
    INFO:            { bar: "bg-teal-600",   fg: "text-white",     sub: "text-white/70"  },
  }[current.type as "ALERTA" | "IMPORTED" | "MANUAL_REQUIRED" | "INFO"];

  const Icon = () => {
    if (current.type === "ALERTA") return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="flex-shrink-0">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
        <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
      </svg>
    );
    if (current.type === "MANUAL_REQUIRED") return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="flex-shrink-0">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
    );
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="flex-shrink-0">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
    );
  };

  return (
    <div
      className="overflow-hidden transition-all duration-300 ease-in-out"
      style={{ maxHeight: barVisible ? "3rem" : "0", opacity: barVisible ? 1 : 0 }}
    >
      <div className={`${style.bar} w-full`}>
        <div
          className="max-w-6xl mx-auto px-5 md:px-12 py-2 flex items-center justify-center gap-2 transition-opacity duration-200"
          style={{ opacity: textVisible ? 1 : 0 }}
        >
          <span className={style.fg}><Icon /></span>
          {/* Mobile: title only */}
          <p className={`md:hidden text-xs font-black truncate text-center ${style.fg}`}>
            {current.title}
          </p>
          {/* Desktop: title + body */}
          <p className={`hidden md:block text-xs font-black text-center ${style.fg}`}>
            {current.title}
            {current.body && (
              <span className={`font-normal ml-1.5 ${style.sub}`}>{current.body}</span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Welcome header ─────────────────────────────────────────────────────────────

function WelcomeHeader({ name }: { name: string }) {
  const t = useT();
  const hour = new Date().getHours();
  const greeting =
    hour < 6  ? t("greeting.night")      :
    hour < 12 ? t("greeting.morning")    :
    hour < 20 ? t("greeting.afternoon")  :
                t("greeting.night");

  return (
    <div className="pb-2">
      <h1 className="text-4xl font-black text-slate-800 leading-tight">{t("home.title", { name })}</h1>
      <p className="text-slate-400 text-sm font-bold">{greeting}</p>
    </div>
  );
}

// ── All-paid dashboard ─────────────────────────────────────────────────────────

interface AllPaidDashboardProps {
  tarjetas: import("../components/StatementCard").Statement[];
  savings: { total_saved: number; count: number } | null;
}

function AllPaidDashboard({ tarjetas, savings }: AllPaidDashboardProps) {
  const t = useT();

  // Deduplicate cards by bank + last_four_digits, pick the one with the latest closing_date
  const uniqueCards = Object.values(
    tarjetas.reduce((acc, s) => {
      const key = `${s.bank_name}__${s.last_four_digits}`;
      if (!acc[key] || s.closing_date! > acc[key].closing_date!) acc[key] = s;
      return acc;
    }, {} as Record<string, typeof tarjetas[0]>)
  );

  // Use next_closing_date from PDF; fall back to closing_date + 30d only if missing
  const nextClosings = uniqueCards
    .map(s => {
      let d: Date;
      if (s.next_closing_date) {
        d = new Date(s.next_closing_date + "T00:00:00");
      } else {
        const anchor = s.closing_date ?? s.due_date;
        d = new Date(anchor + "T00:00:00");
        d.setDate(d.getDate() + 30);
      }
      return { s, date: d, isReal: !!s.next_closing_date };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 4);

  const fmtClose = (d: Date) =>
    fmtDateObj(d, { day: "numeric", month: "short" });

  const fmtSaved = (n: number) =>
    new Intl.NumberFormat(undefined, {
      style: "currency", currency: "ARS",
      currencyDisplay: "narrowSymbol", maximumFractionDigits: 0,
    }).format(n);

  return (
    <div className="rounded-3xl bg-[#090957] overflow-hidden shadow-2xl shadow-[#090957]/30">
      {/* Decorative glow */}
      <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#5ce1e6]/8 blur-3xl pointer-events-none" />

      {/* ── Header: all good ── */}
      <div className="px-6 pt-6 pb-5 flex items-start gap-4">
        <div className="w-11 h-11 rounded-2xl bg-emerald-400/20 flex items-center justify-center flex-shrink-0 mt-0.5">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.8" strokeLinecap="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <div>
          <p className="text-white font-black text-xl leading-tight">{t("home.allPaidTitle")}</p>
          <p className="text-white/50 text-sm font-bold mt-0.5">{t("home.allPaidSubtitle")}</p>
        </div>
      </div>

      <div className="h-px bg-white/8 mx-6" />

      {/* ── Next closings ── */}
      <div className="px-6 py-4">
        <p className="text-[9px] font-black uppercase tracking-widest text-white/40 mb-3">
          {t("home.nextClosings")}
        </p>
        <div className="space-y-2">
          {nextClosings.map(({ s, date, isReal }) => (
            <div key={s.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-1.5 h-1.5 rounded-full bg-[#5ce1e6]/60 flex-shrink-0" />
                <p className="text-white/80 font-bold text-sm">
                  {s.bank_name}
                  <span className="text-white/35 font-semibold ml-1.5 text-xs">
                    •{s.last_four_digits === "----" ? "xxxx" : s.last_four_digits}
                  </span>
                </p>
              </div>
              <p className="text-white/55 font-black text-xs">
                {!isReal && <span className="text-white/25 mr-0.5">~</span>}
                {fmtClose(date)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Savings summary ── */}
      <div className="h-px bg-white/8 mx-6" />
      <div className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/8 flex items-center justify-center flex-shrink-0">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#5ce1e6" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
          </div>
          <div>
            <p className="text-white/80 font-black text-sm leading-tight">{t("savings.title")}</p>
            {savings && savings.count > 0 ? (
              <p className="text-white/40 text-[11px] font-bold">{t("savings.payments", { n: savings.count })}</p>
            ) : (
              <p className="text-white/40 text-[11px] font-bold">{t("savings.subtitle")}</p>
            )}
          </div>
        </div>
        {savings && savings.total_saved > 0 ? (
          <div className="text-right">
            <p className="text-[9px] font-black uppercase tracking-widest text-[#5ce1e6]/60 mb-0.5">{t("savings.total")}</p>
            <p className="text-[#5ce1e6] font-black text-lg leading-none">{fmtSaved(savings.total_saved)}</p>
          </div>
        ) : (
          <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function Home() {
  const { data: session, status: sessionStatus } = useSession();
  const router   = useRouter();
  const pathname = usePathname();
  const t = useT();
  const { isFree } = usePlan();
  const showUpgrade = useProUpgrade();
  const [showModal, setShowModal] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailSyncing, setGmailSyncing] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [savings, setSavings] = useState<{ total_saved: number; count: number } | null>(null);
  const [savingsLoaded, setSavingsLoaded] = useState(false);
  const [dniMissing, setDniMissing] = useState(false);
  const [dniDismissed, setDniDismissed] = useState(false);
  const [dniInput, setDniInput] = useState("");
  const [savingDni, setSavingDni] = useState(false);
  const [dniError, setDniError] = useState(false);
  const {
    userId, setUserId, userEmail, setUserEmail,
    tarjetas, loading: loadingCards, error, buscarTarjetas,
    eliminarTarjeta,
  } = useStatements();

  useEffect(() => {
    if (session?.user?.id) setUserId(session.user.id);
    if (session?.user?.email) setUserEmail(session.user.email);
  }, [session, setUserId, setUserEmail]);

  useEffect(() => {
    if (userId) buscarTarjetas();
  }, [userId]);

  // Refresca al volver desde la pantalla de detalle de tarjeta y limpia toasts obsoletos
  useEffect(() => {
    if (!userId || pathname !== "/") return;
    buscarTarjetas();
    // Eliminar del estado local cualquier toast cuya notificación ya no existe en DB
    // (ej: alerta de tarjeta vencida que fue pagada)
    apiFetch(`${BACKEND}/api/v1/notifications`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return;
        const activeIds = new Set<string>((data.notifications ?? []).map((n: any) => n.id as string));
        setToasts(prev => prev.filter(t => activeIds.has(t.id)));
      })
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    if (!userId) return;
    apiFetch(`${BACKEND}/api/v1/users/${userId}/profile`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d && !d.dni) setDniMissing(true); })
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    apiFetch(`${BACKEND}/api/v1/users/${userId}/savings`)
      .then(r => r.json())
      .then(d => {
        setSavings({ total_saved: d.total_saved ?? 0, count: d.count ?? 0 });
        setSavingsLoaded(true);
      })
      .catch(() => setSavingsLoaded(true));
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    apiFetch(`${BACKEND}/api/v1/gmail/status`)
      .then(r => r.json())
      .then(d => {
        setGmailConnected(d.connected);
        if (d.connected && d.last_sync_at) {
          // Not first time — auto-sync if stale (>12h)
          const hoursSince = (Date.now() - new Date(d.last_sync_at).getTime()) / 3_600_000;
          if (hoursSince > 12) {
            apiFetch(`${BACKEND}/api/v1/gmail/sync`, { method: "POST" })
              .then(() => { buscarTarjetas(); pushNewToasts(); })
              .catch(() => {});
          }
        }
        // If last_sync_at is null → first login, skip auto-sync so user can set DNI first
      })
      .catch(() => {});
  }, [userId]);

  const shownIds = useRef(new Set<string>());

  const pushNewToasts = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await apiFetch(`${BACKEND}/api/v1/notifications`);
      const data = await res.json();
      const fresh: Toast[] = (data.notifications ?? [])
        .filter((n: any) => {
          if (shownIds.current.has(n.id)) return false;
          // ALERTA and INFO always surface on every app open (conditions may still be active)
          if (n.type === "ALERTA" || n.type === "INFO") return true;
          return !n.is_read;
        })
        .slice(0, 4)
        .map((n: any) => {
          let title = n.title;
          let body = n.body;
          if (n.type === "MANUAL_REQUIRED" && body) {
            try {
              const parsed = JSON.parse(body);
              body = `${parsed.subject ?? ""} · Abrí el mail y subí el PDF manualmente`.trim();
            } catch {}
          }
          return { id: n.id, type: n.type, title, body };
        });
      if (fresh.length > 0) {
        fresh.forEach(t => shownIds.current.add(t.id));
        setToasts(prev => [...prev, ...fresh].slice(-4));
      }
    } catch {}
  }, [userId]);

  useEffect(() => {
    if (!userId || loadingCards) return;
    pushNewToasts();
  }, [userId, loadingCards]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleQuickSync = useCallback(async () => {
    if (!userId || gmailSyncing) return;
    setGmailSyncing(true);
    try {
      const res = await apiFetch(`${BACKEND}/api/v1/gmail/sync`, { method: "POST" });
      if (res.status === 429) {
        const data = await res.json().catch(() => ({}));
        setToasts(prev => [
          ...prev,
          {
            id:    `ratelimit-${Date.now()}`,
            type:  "ALERTA" as const,
            title: t("notifications.rateLimitTitle"),
            body:  (data as any).detail ?? t("notifications.rateLimitTitle"),
          },
        ].slice(-4));
      } else {
        buscarTarjetas();
        pushNewToasts();
      }
    } catch {}
    setGmailSyncing(false);
  }, [userId, gmailSyncing, buscarTarjetas, pushNewToasts]);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    if (userId) {
      apiFetch(`${BACKEND}/api/v1/notifications/${id}/read`, { method: "PATCH" }).catch(() => {});
    }
  }, [userId]);

  const { groupedByBank, globalTotals, priorityGroup } = useMemo(() => {
    const groups = tarjetas.reduce((acc, t) => {
      const bank = t.bank_name || "Otros";
      const currency = t.currency || "ARS";
      if (!acc[bank]) acc[bank] = { cards: [], subtotals: {} };
      acc[bank].cards.push(t);
      if (t.payment_status === "PENDING") {
        const amount = parseFloat(t.amount_due) || 0;
        acc[bank].subtotals[currency] = (acc[bank].subtotals[currency] || 0) + amount;
      }
      return acc;
    }, {} as Record<string, { cards: typeof tarjetas; subtotals: TotalsByCurrency }>);

    const totals = tarjetas
      .filter(t => t.payment_status === "PENDING")
      .reduce((acc, t) => {
        const currency = t.currency || "ARS";
        const amount = parseFloat(t.amount_due) || 0;
        acc[currency] = (acc[currency] || 0) + amount;
        return acc;
      }, {} as TotalsByCurrency);

    const pending = tarjetas.filter(t => t.payment_status === "PENDING");
    let priority: typeof tarjetas | null = null;
    if (pending.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const sorted = [...pending].sort((a, b) => {
        const da = new Date(a.due_date + "T00:00:00").getTime() - today.getTime();
        const db = new Date(b.due_date + "T00:00:00").getTime() - today.getTime();
        if (da >= 0 && db >= 0) return da - db;
        if (da < 0  && db < 0)  return db - da;
        return da >= 0 ? -1 : 1;
      });
      const first = sorted[0];
      priority = tarjetas.filter(
        t => t.bank_name === first.bank_name &&
             t.last_four_digits === first.last_four_digits &&
             t.due_date === first.due_date
      );
    }

    return { groupedByBank: groups, globalTotals: totals, priorityGroup: priority };
  }, [tarjetas]);

  const firstName = session?.user?.name?.split(" ")[0]
    || session?.user?.email?.split("@")[0]
    || "vos";

  const pendingCount = tarjetas.filter(t => t.payment_status === "PENDING").length;

  return (
    <div className="min-h-screen bg-slate-50">

      {sessionStatus === "loading" || (sessionStatus === "authenticated" && (!userId || loadingCards)) ? (
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-14 h-14 border-4 border-[#090957] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
      <>
      <AppHeader totals={globalTotals} />

      {toasts.length > 0 && (
        <NotifSubheader toasts={toasts} onDismiss={dismissToast} />
      )}

      {dniMissing && !dniDismissed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-5">
            {/* Icon */}
            <div className="w-14 h-14 rounded-2xl bg-[#090957]/10 flex items-center justify-center mx-auto">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#090957" strokeWidth="2" strokeLinecap="round">
                <rect x="3" y="4" width="18" height="16" rx="2"/>
                <path d="M7 8h10M7 12h6"/>
                <circle cx="16" cy="14" r="2"/>
              </svg>
            </div>

            {/* Text */}
            <div className="text-center">
              <h2 className="text-lg font-black text-slate-800 mb-1">Completá tu perfil</h2>
              <p className="text-sm text-slate-500 leading-snug">
                Algunos bancos como <strong>Supervielle</strong> protegen sus PDFs con contraseña. Kard usa tu DNI para desbloquearlos automáticamente.
              </p>
            </div>

            {/* Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">DNI</label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Sin puntos ni espacios"
                value={dniInput}
                onChange={e => setDniInput(e.target.value.replace(/\D/g, ""))}
                className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-[#090957]/30"
                autoFocus
              />
            </div>

            {dniError && (
              <p className="text-red-500 text-xs font-semibold text-center -mt-1">
                No se pudo guardar. Cerrá sesión y volvé a entrar.
              </p>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-2">
              <button
                onClick={async () => {
                  if (!dniInput.trim() || !userId) return;
                  setSavingDni(true);
                  setDniError(false);
                  try {
                    const res = await apiFetch(`${BACKEND}/api/v1/users/${userId}/profile`, {
                      method: "PATCH",
                      body: JSON.stringify({ dni: dniInput.trim() }),
                    });
                    if (res.ok) {
                      setDniMissing(false);
                    } else {
                      setDniError(true);
                    }
                  } catch {
                    setDniError(true);
                  } finally {
                    setSavingDni(false);
                  }
                }}
                disabled={!dniInput.trim() || savingDni}
                className="w-full bg-[#090957] text-white font-black py-3 rounded-2xl text-sm hover:bg-[#0c0c7a] transition-all disabled:opacity-40"
              >
                {savingDni ? "Guardando..." : "Guardar DNI"}
              </button>
              <button
                onClick={() => setDniDismissed(true)}
                className="w-full text-slate-400 font-bold py-2 text-sm hover:text-slate-600 transition-colors"
              >
                Ahora no
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-5 md:px-12 py-6 md:py-10">
        {session ? (
          <div className="space-y-5">

            {/* Welcome */}
            <WelcomeHeader name={firstName} />

            {/* Error */}
            {error && (
              <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-center font-bold">
                {error}
              </div>
            )}

            {/* Empty state */}
            {tarjetas.length === 0 && !error && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-[#090957]/8 mb-6">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#090957" strokeWidth="1.5" strokeLinecap="round">
                    <rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>
                  </svg>
                </div>
                <h2 className="text-2xl font-black text-slate-800 mb-2">{t("home.emptyTitle")}</h2>
                <p className="text-slate-400 text-sm mb-8 max-w-xs">
                  {t("home.emptyBody")}
                </p>
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-3 bg-[#090957] hover:bg-[#0c0c7a] text-white font-black px-8 py-4 rounded-2xl transition-all shadow-xl shadow-[#090957]/30 active:scale-[0.98] text-base"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                    {t("home.addStatement")}
                  </button>

                  <button
                    onClick={() => {
                      if (isFree) { showUpgrade("plans.proF2"); return; }
                      if (gmailConnected) { handleQuickSync(); } else { router.push("/profile"); }
                    }}
                    disabled={gmailSyncing}
                    className="flex items-center gap-3 border-2 border-[#090957]/20 hover:border-[#090957]/50 hover:bg-[#090957]/5 text-[#090957] font-black px-8 py-4 rounded-2xl transition-all active:scale-[0.98] text-base disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={gmailSyncing ? "animate-spin" : ""}>
                      {gmailSyncing ? (
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      ) : (
                        <>
                          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                          <polyline points="22,6 12,13 2,6"/>
                        </>
                      )}
                    </svg>
                    {gmailSyncing ? t("home.syncing") : gmailConnected ? t("home.syncGmail") : t("home.connectGmail")}
                    {isFree && (
                      <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-600">Pro</span>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Savings widget — only shown when there are pending cards (otherwise it's inside AllPaidDashboard) */}
            {savingsLoaded && priorityGroup && savings && savings.total_saved > 0 && (
              <div className="flex items-center justify-between px-5 py-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-emerald-800 font-black text-sm leading-tight">{t("savings.title")}</p>
                    <p className="text-emerald-600 text-[11px] font-bold">{t("savings.payments", { n: savings.count })}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-black uppercase tracking-widest text-emerald-500 mb-0.5">{t("savings.total")}</p>
                  <p className="text-emerald-700 font-black text-lg leading-none">
                    {new Intl.NumberFormat(undefined, { style: "currency", currency: "ARS", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(savings.total_saved)}
                  </p>
                </div>
              </div>
            )}

            {/* Priority card — or all-paid dashboard */}
            {tarjetas.length > 0 && (
              priorityGroup ? (
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">
                    {t("home.priorityLabel")}
                  </p>
                  <PriorityCard tarjetas={priorityGroup} />
                </div>
              ) : (
                <div className="relative overflow-hidden">
                  <AllPaidDashboard tarjetas={tarjetas} savings={savings} />
                </div>
              )
            )}

            {/* Banks */}
            {tarjetas.length > 0 && (
              <div className="space-y-6">
                {priorityGroup && (
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {t("home.allCards")}
                  </p>
                )}
                {(Object.entries(groupedByBank) as [string, typeof groupedByBank[string]][]).map(([bankName, data]) => (
                  <BankSection
                    key={bankName}
                    bankName={bankName}
                    cards={data.cards}
                    subtotals={data.subtotals}
                    onDelete={eliminarTarjeta}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Unauthenticated — only shown when sessionStatus === "unauthenticated" */
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-[#090957] mb-8 shadow-2xl shadow-[#090957]/30">
              <img src="/logo_transparent.png" alt="Kard" className="w-14 h-14 object-contain" />
            </div>
            <h2 className="text-3xl font-black text-slate-800 mb-3">{t("landing.headline")}</h2>
            <p className="text-slate-400 text-base max-w-sm mb-10">
              {t("landing.body")}
            </p>
            <Link
              href="/login"
              className="bg-[#090957] hover:bg-[#0c0c7a] text-white font-black px-8 py-4 rounded-2xl transition-all shadow-xl shadow-[#090957]/30 active:scale-[0.98] text-base"
            >
              {t("landing.login")}
            </Link>
          </div>
        )}
      </main>

      {/* FAB */}
      {session && userId && (
        <UploadButton
          onClick={() => setShowModal(true)}
          onSync={handleQuickSync}
          syncing={gmailSyncing}
          syncDisabled={!gmailConnected}
        />
      )}

      {/* Modal */}
      {showModal && session && (
        <UploadModal
          userId={userId}
          userEmail={userEmail}
          onSuccess={() => { buscarTarjetas(); pushNewToasts(); }}
          onClose={() => setShowModal(false)}
        />
      )}
      </>
      )}

    </div>
  );
}
