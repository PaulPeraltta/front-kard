"use client";

import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState, useCallback } from "react";
import BankSection from "../components/BankSection";
import AppHeader from "../components/AppHeader";
import PriorityCard from "../components/PriorityCard";
import UploadButton from "../components/UploadButton";
import UploadModal from "../components/UploadModal";
import ToastContainer, { type Toast } from "../components/ToastContainer";
import { useStatements } from "../hooks/useStatements";
import Link from "next/link";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

type TotalsByCurrency = Record<string, number>;

export default function Home() {
  const { data: session } = useSession();
  const [showModal, setShowModal] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailSyncing, setGmailSyncing] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [toastsShown, setToastsShown] = useState(false);
  const {
    userId, setUserId, userEmail, setUserEmail,
    tarjetas, error, buscarTarjetas,
    eliminarTarjeta,
  } = useStatements();

  useEffect(() => {
    if (session?.user?.id) setUserId(session.user.id);
    if (session?.user?.email) setUserEmail(session.user.email);
  }, [session, setUserId, setUserEmail]);

  useEffect(() => {
    if (userId) buscarTarjetas();
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    fetch(`${BACKEND}/api/v1/gmail/status?user_id=${userId}`)
      .then(r => r.json())
      .then(d => {
        setGmailConnected(d.connected);
        // Auto-sync if connected and last sync was more than 12 hours ago (or never)
        if (d.connected) {
          const lastSync = d.last_sync_at ? new Date(d.last_sync_at).getTime() : 0;
          const hoursSince = (Date.now() - lastSync) / 3_600_000;
          if (hoursSince > 12) {
            fetch(`${BACKEND}/api/v1/gmail/sync?user_id=${userId}`, { method: "POST" })
              .then(() => buscarTarjetas())
              .catch(() => {});
          }
        }
      })
      .catch(() => {});
  }, [userId]);

  const handleQuickSync = useCallback(async () => {
    if (!userId || gmailSyncing) return;
    setGmailSyncing(true);
    try {
      await fetch(`${BACKEND}/api/v1/gmail/sync?user_id=${userId}`, { method: "POST" });
      buscarTarjetas();
    } catch {}
    setGmailSyncing(false);
  }, [userId, gmailSyncing, buscarTarjetas]);

  // Show unread notifications as toasts once per session
  useEffect(() => {
    if (!userId || toastsShown) return;
    fetch(`${BACKEND}/api/v1/notifications?user_id=${userId}`)
      .then(r => r.json())
      .then(data => {
        const unread: Toast[] = (data.notifications ?? [])
          .filter((n: any) => !n.is_read)
          .slice(0, 4)
          .map((n: any) => ({ id: n.id, type: n.type, title: n.title, body: n.body }));
        if (unread.length > 0) setToasts(unread);
        setToastsShown(true);
      })
      .catch(() => { setToastsShown(true); });
  }, [userId, toastsShown]);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    // Mark as read in background
    if (userId) {
      fetch(`${BACKEND}/api/v1/notifications/${id}/read?user_id=${userId}`, { method: "PATCH" }).catch(() => {});
    }
  }, [userId]);

  const { groupedByBank, globalTotals, priorityGroup, expiredCount, expiredTotals, usdCardCount, usdTotals } = useMemo(() => {
    const groups = tarjetas.reduce((acc, t) => {
      const bank = t.bank_name || "Otros";
      const currency = t.currency || "ARS";
      const amount = parseFloat(t.amount_due) || 0;
      if (!acc[bank]) acc[bank] = { cards: [], subtotals: {} };
      acc[bank].cards.push(t);
      acc[bank].subtotals[currency] = (acc[bank].subtotals[currency] || 0) + amount;
      return acc;
    }, {} as Record<string, { cards: typeof tarjetas; subtotals: TotalsByCurrency }>);

    const totals = tarjetas.reduce((acc, t) => {
      const currency = t.currency || "ARS";
      const amount = parseFloat(t.amount_due) || 0;
      acc[currency] = (acc[currency] || 0) + amount;
      return acc;
    }, {} as TotalsByCurrency);

    // Priority card: next upcoming due date, or most recently expired if all past
    const pending = tarjetas.filter(t => t.payment_status === "PENDING");
    let priority: typeof tarjetas | null = null;
    if (pending.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const sorted = [...pending].sort((a, b) => {
        const da = new Date(a.due_date + "T00:00:00").getTime() - today.getTime();
        const db = new Date(b.due_date + "T00:00:00").getTime() - today.getTime();
        if (da >= 0 && db >= 0) return da - db;   // ambas futuras: más próxima primero
        if (da < 0  && db < 0)  return db - da;   // ambas pasadas: más reciente primero
        return da >= 0 ? -1 : 1;                  // futura gana sobre pasada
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

  return (
    <div className="min-h-screen bg-slate-50">

      <AppHeader totals={globalTotals} />

      {/* ── Content ── */}
      <main className="max-w-6xl mx-auto px-6 md:px-12 py-10">
        {session ? (
          <div className="space-y-6">

            {/* Error */}
            {error && (
              <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-center font-bold">
                {error}
              </div>
            )}

            {/* Empty state */}
            {tarjetas.length === 0 && !error && (
              <div className="flex flex-col items-center justify-center py-28 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-[#090957]/8 mb-6">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#090957" strokeWidth="1.5" strokeLinecap="round">
                    <rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>
                  </svg>
                </div>
                <h2 className="text-2xl font-black text-slate-800 mb-2">Todavía no tenés resúmenes</h2>
                <p className="text-slate-400 text-sm mb-8 max-w-xs">
                  Subí tu primer PDF y Kard organiza todo automáticamente.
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
                    Agregar resumen
                  </button>

                  <button
                    onClick={handleQuickSync}
                    disabled={gmailSyncing || !gmailConnected}
                    title={!gmailConnected ? "Conectá tu Gmail desde el perfil" : undefined}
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
                    {gmailSyncing ? "Sincronizando..." : "Automatizar con Gmail"}
                  </button>
                </div>
              </div>
            )}

            {/* Priority card */}
            {priorityGroup && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">
                  Atención prioritaria
                </p>
                <PriorityCard tarjetas={priorityGroup} />
              </div>
            )}

            {/* Banks */}
            {tarjetas.length > 0 && (
              <div className="space-y-6">
                {priorityGroup && (
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Todas las tarjetas
                  </p>
                )}
                {Object.entries(groupedByBank).map(([bankName, data]) => (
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
          /* Not logged in */
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-[#090957] mb-8 shadow-2xl shadow-[#090957]/30">
              <img src="/logo_transparent.png" alt="Kard" className="w-14 h-14 object-contain" />
            </div>
            <h2 className="text-3xl font-black text-slate-800 mb-3">Tu billetera, ordenada.</h2>
            <p className="text-slate-400 text-base max-w-sm mb-10">
              Kard organiza todos tus resúmenes en cualquier moneda.
            </p>
            <Link
              href="/login"
              className="bg-[#090957] hover:bg-[#0c0c7a] text-white font-black px-8 py-4 rounded-2xl transition-all shadow-xl shadow-[#090957]/30 active:scale-[0.98] text-base"
            >
              Iniciar sesión →
            </Link>
          </div>
        )}
      </main>

      {/* FAB */}
      {session && (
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
          onSuccess={buscarTarjetas}
          onClose={() => setShowModal(false)}
        />
      )}

    </div>
  );
}
