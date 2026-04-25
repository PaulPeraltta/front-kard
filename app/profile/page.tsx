"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";

interface Statement {
  id: string;
  bank_name: string;
  last_four_digits: string;
  due_date: string;
  amount_due: string;
  currency: string;
  payment_status: "PENDING" | "MINIMUM_PAID" | "FULLY_PAID";
}

const PLAN_FREE = {
  id: "free",
  name: "Gratuito",
  badge: "Beta",
  badgeColor: "bg-[#5ce1e6]/20 text-[#090957]",
  price: "Sin costo",
  features: [
    "Hasta 5 resúmenes activos",
    "Extracción automática",
    "Calculadora de intereses",
    "Soporte por email",
  ],
  limits: ["Sin historial de más de 3 meses"],
};

const PLAN_PRO = {
  id: "pro",
  name: "Pro",
  badge: "Próximamente",
  badgeColor: "bg-slate-100 text-slate-400",
  price: "$ por mes",
  features: [
    "Resúmenes ilimitados",
    "Historial completo",
    "Exportar a Excel / PDF",
    "Alertas inteligentes",
    "Soporte prioritario",
  ],
  limits: [],
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-4">{children}</p>
  );
}

function InfoField({ label, value, editable, onEdit }: {
  label: string; value: string; editable?: boolean; onEdit?: () => void;
}) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-slate-50 last:border-0">
      <div>
        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">{label}</p>
        <p className="text-slate-800 font-bold text-sm">{value}</p>
      </div>
      {editable && (
        <button
          onClick={onEdit}
          className="text-[#090957] text-xs font-black hover:underline flex-shrink-0 ml-4"
        >
          Editar
        </button>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [statements, setStatements] = useState<Statement[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [tempName, setTempName] = useState("");
  const [dni, setDni] = useState("");
  const [editingDni, setEditingDni] = useState(false);
  const [tempDni, setTempDni] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailLastSync, setGmailLastSync] = useState<string | null>(null);
  const [gmailSyncing, setGmailSyncing] = useState(false);
  const [gmailSyncResult, setGmailSyncResult] = useState<string | null>(null);

  useEffect(() => {
    if (session?.user?.name) setDisplayName(session.user.name);
  }, [session]);

  useEffect(() => {
    if (!session?.user?.id) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/${session.user.id}/profile`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return;
        if (data.name) setDisplayName(data.name);
        if (data.dni)  setDni(data.dni);
      })
      .catch(() => {});
  }, [session]);

  function saveProfile(updates: { name?: string; dni?: string }) {
    if (!session?.user?.id) return;
    setSavingProfile(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/${session.user.id}/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })
      .then(r => r.json())
      .then(data => {
        if (data.name !== undefined) setDisplayName(data.name ?? "");
        if (data.dni  !== undefined) setDni(data.dni ?? "");
      })
      .catch(() => {})
      .finally(() => setSavingProfile(false));
  }

  useEffect(() => {
    if (!session?.user?.id) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/statements/user/${session.user.id}`)
      .then(r => r.json())
      .then(data => setStatements(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoadingStats(false));
  }, [session]);

  useEffect(() => {
    if (!session?.user?.id) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/status?user_id=${session.user.id}`)
      .then(r => r.json())
      .then(data => {
        setGmailConnected(data.connected);
        setGmailLastSync(data.last_sync_at ?? null);
      })
      .catch(() => {});
  }, [session]);

  function connectGmail() {
    if (!session?.user?.id) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/auth-url?user_id=${session.user.id}`)
      .then(r => r.json())
      .then(data => { window.location.href = data.url; })
      .catch(() => {});
  }

  function disconnectGmail() {
    if (!session?.user?.id) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/disconnect?user_id=${session.user.id}`, {
      method: "DELETE",
    })
      .then(() => { setGmailConnected(false); setGmailLastSync(null); setGmailSyncResult(null); })
      .catch(() => {});
  }

  function syncGmail() {
    if (!session?.user?.id) return;
    setGmailSyncing(true);
    setGmailSyncResult(null);
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/sync?user_id=${session.user.id}`, {
      method: "POST",
    })
      .then(r => r.json())
      .then(data => {
        setGmailLastSync(new Date().toISOString());
        if (data.processed > 0) {
          setGmailSyncResult(`${data.processed} resumen${data.processed > 1 ? "es" : ""} importado${data.processed > 1 ? "s" : ""} correctamente.`);
        } else {
          setGmailSyncResult("No se encontraron resúmenes nuevos.");
        }
      })
      .catch(() => setGmailSyncResult("Error al sincronizar."))
      .finally(() => setGmailSyncing(false));
  }

  const stats = useMemo(() => {
    const uniqueCards = new Set(
      statements.map(s => `${s.bank_name}|${s.last_four_digits}|${s.due_date}`)
    ).size;
    const pending = statements.filter(s => s.payment_status === "PENDING");
    const pendingCards = new Set(
      pending.map(s => `${s.bank_name}|${s.last_four_digits}|${s.due_date}`)
    ).size;
    const totalsByCurrency = statements
      .filter(s => s.payment_status !== "FULLY_PAID")
      .reduce((acc, s) => {
        const cur = s.currency || "ARS";
        acc[cur] = (acc[cur] || 0) + (parseFloat(s.amount_due) || 0);
        return acc;
      }, {} as Record<string, number>);
    return { uniqueCards, pendingCards, totalsByCurrency };
  }, [statements]);

  const fmtMoney = (amount: number, currency: string) =>
    new Intl.NumberFormat(undefined, {
      style: "currency", currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 2,
    }).format(amount);

  if (status === "loading") return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <div className="flex items-center justify-center py-40">
        <div className="w-10 h-10 border-4 border-[#090957] border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  );

  if (!session) { router.push("/login"); return null; }

  const initial = (displayName ?? session.user?.email ?? "U").charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />

      <main className="max-w-4xl mx-auto px-6 md:px-12 py-10 space-y-6">

        {/* Back */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-slate-400 hover:text-slate-700 text-sm font-bold transition-colors"
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          Volver
        </button>

        {/* ── Avatar card ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-[#090957] to-[#1a1a8c]" />
          <div className="px-8 pb-8">
            <div className="-mt-10 mb-5">
              {session.user?.image ? (
                <img src={session.user.image} alt="" className="w-20 h-20 rounded-2xl object-cover border-4 border-white shadow-lg" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[#5ce1e6] flex items-center justify-center border-4 border-white shadow-lg">
                  <span className="text-[#090957] font-black text-3xl">{initial}</span>
                </div>
              )}
            </div>
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-black text-slate-800 leading-tight">{displayName || "Usuario"}</h1>
                <p className="text-slate-400 text-sm mt-0.5">{session.user?.email}</p>
              </div>
              <span className="mt-1 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl bg-slate-100 text-slate-400">
                Plan gratuito
              </span>
            </div>
          </div>
        </div>

        {/* ── Información personal ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>Información personal</SectionTitle>

          {editingName ? (
            <div className="space-y-3">
              <div>
                <label className="block text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                  Nombre para mostrar
                </label>
                <input
                  autoFocus
                  type="text"
                  value={tempName}
                  onChange={e => setTempName(e.target.value)}
                  maxLength={50}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-slate-800 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#090957]/20 focus:border-[#090957] transition-all"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditingName(false); }}
                  className="flex-1 border border-slate-200 text-slate-500 font-bold py-2.5 rounded-2xl text-sm hover:bg-slate-50 transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    if (tempName.trim()) {
                      saveProfile({ name: tempName.trim() });
                    }
                    setEditingName(false);
                  }}
                  disabled={savingProfile}
                  className="flex-1 bg-[#090957] text-white font-black py-2.5 rounded-2xl text-sm hover:bg-[#0c0c7a] transition-all disabled:opacity-50"
                >
                  Guardar
                </button>
              </div>
            </div>
          ) : (
            <div>
              <InfoField
                label="Nombre"
                value={displayName || "—"}
                editable
                onEdit={() => { setTempName(displayName); setEditingName(true); }}
              />
              <InfoField label="Email principal" value={session.user?.email ?? "—"} />
              <InfoField
                label="Proveedor de acceso"
                value="Google"
              />

              {/* DNI */}
              {editingDni ? (
                <div className="py-3.5 space-y-3">
                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                      DNI
                    </label>
                    <input
                      autoFocus
                      type="text"
                      inputMode="numeric"
                      value={tempDni}
                      onChange={e => setTempDni(e.target.value.replace(/\D/g, ""))}
                      maxLength={11}
                      placeholder="Sin puntos ni espacios"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-slate-800 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#090957]/20 focus:border-[#090957] transition-all"
                    />
                    <p className="text-[10px] text-slate-400 mt-1.5">
                      Se usa para desencriptar resúmenes bancarios protegidos con contraseña.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingDni(false)}
                      className="flex-1 border border-slate-200 text-slate-500 font-bold py-2.5 rounded-2xl text-sm hover:bg-slate-50 transition-all"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => { saveProfile({ dni: tempDni }); setEditingDni(false); }}
                      disabled={savingProfile}
                      className="flex-1 bg-[#090957] text-white font-black py-2.5 rounded-2xl text-sm hover:bg-[#0c0c7a] transition-all disabled:opacity-50"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between py-3.5">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">DNI</p>
                    {dni ? (
                      <p className="text-slate-800 font-bold text-sm">
                        {"•".repeat(Math.max(0, dni.length - 3))}{dni.slice(-3)}
                      </p>
                    ) : (
                      <p className="text-slate-300 font-bold text-sm italic">Sin configurar</p>
                    )}
                  </div>
                  <button
                    onClick={() => { setTempDni(dni); setEditingDni(true); }}
                    className="text-[#090957] text-xs font-black hover:underline flex-shrink-0 ml-4"
                  >
                    {dni ? "Editar" : "Agregar"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Gmail ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>Importación automática</SectionTitle>

          <div className="flex items-start gap-4">
            {/* Gmail icon */}
            <div className="w-11 h-11 rounded-2xl bg-slate-50 flex items-center justify-center flex-shrink-0">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="#cbd5e1" strokeWidth="1.5" strokeLinejoin="round"/>
                <polyline points="22,6 12,13 2,6" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <p className="font-black text-slate-800 text-sm">Gmail</p>
                {gmailConnected && (
                  <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                    Conectado
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {gmailConnected
                  ? "Kard escanea tu bandeja y detecta resúmenes de bancos automáticamente."
                  : "Conectá tu Gmail para que Kard importe tus resúmenes automáticamente."}
              </p>
              {gmailConnected && gmailLastSync && (
                <p className="text-[10px] text-slate-300 font-bold mt-1">
                  Última sincronización: {new Date(gmailLastSync).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
                </p>
              )}
              {gmailSyncResult && (
                <p className="text-[11px] font-bold mt-2 text-[#090957]">{gmailSyncResult}</p>
              )}
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            {gmailConnected ? (
              <>
                <button
                  onClick={syncGmail}
                  disabled={gmailSyncing}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#090957] text-white font-black py-2.5 rounded-2xl text-sm hover:bg-[#0c0c7a] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {gmailSyncing ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <polyline points="23 4 23 10 17 10"/>
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                    </svg>
                  )}
                  {gmailSyncing ? "Sincronizando…" : "Sincronizar ahora"}
                </button>
                <button
                  onClick={disconnectGmail}
                  className="px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-400 text-sm font-bold hover:bg-slate-50 hover:text-red-400 transition-all"
                >
                  Desconectar
                </button>
              </>
            ) : (
              <button
                onClick={connectGmail}
                className="w-full flex items-center justify-center gap-2 bg-[#090957] text-white font-black py-2.5 rounded-2xl text-sm hover:bg-[#0c0c7a] transition-all"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                Conectar Gmail
              </button>
            )}
          </div>
        </div>

        {/* ── Suscripción ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>Suscripción</SectionTitle>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Plan actual */}
            <div className="relative rounded-2xl border-2 border-[#090957] bg-[#090957]/3 p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="font-black text-[#090957] text-base">{PLAN_FREE.name}</p>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${PLAN_FREE.badgeColor}`}>
                    {PLAN_FREE.badge}
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                    Activo
                  </span>
                </div>
              </div>
              <p className="text-[#090957] font-black text-xl mb-3">{PLAN_FREE.price}</p>
              <ul className="space-y-1.5">
                {PLAN_FREE.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
                    <svg className="w-3.5 h-3.5 text-[#090957] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    {f}
                  </li>
                ))}
                {PLAN_FREE.limits.map(l => (
                  <li key={l} className="flex items-start gap-2 text-xs text-slate-400">
                    <svg className="w-3.5 h-3.5 text-slate-300 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                    {l}
                  </li>
                ))}
              </ul>
            </div>

            {/* Plan Pro - coming soon */}
            <div className="relative rounded-2xl border-2 border-slate-100 bg-slate-50 p-4 opacity-60">
              <div className="flex items-center justify-between mb-3">
                <p className="font-black text-slate-500 text-base">{PLAN_PRO.name}</p>
                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${PLAN_PRO.badgeColor}`}>
                  {PLAN_PRO.badge}
                </span>
              </div>
              <p className="text-slate-400 font-black text-xl mb-3">{PLAN_PRO.price}</p>
              <ul className="space-y-1.5">
                {PLAN_PRO.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-xs text-slate-400">
                    <svg className="w-3.5 h-3.5 text-slate-300 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Upgrade CTA */}
          <button
            disabled
            className="mt-4 w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-400 font-black py-3.5 rounded-2xl text-sm cursor-not-allowed"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            Mejorar a Pro — Próximamente
          </button>
        </div>

        {/* ── Resumen de cuenta ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>Resumen de cuenta</SectionTitle>
          {loadingStats ? (
            <div className="flex justify-center py-6">
              <div className="w-6 h-6 border-2 border-[#090957] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Tarjetas registradas</p>
                <p className="font-black text-2xl text-slate-800">{stats.uniqueCards}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Pendientes de pago</p>
                <p className={`font-black text-2xl ${stats.pendingCards > 0 ? "text-red-500" : "text-slate-800"}`}>
                  {stats.pendingCards}
                </p>
              </div>
              {Object.entries(stats.totalsByCurrency).map(([cur, amt]) => (
                <div key={cur} className="col-span-2 rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Total pendiente {cur}</p>
                  <p className="font-black text-2xl text-slate-800">{fmtMoney(amt, cur)}</p>
                </div>
              ))}
              {Object.keys(stats.totalsByCurrency).length === 0 && (
                <div className="col-span-2 py-4 text-center text-slate-300 font-bold text-sm">Sin deuda pendiente</div>
              )}
            </div>
          )}
        </div>

        {/* ── Cuenta / Cerrar sesión ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 px-6 pt-5 pb-1">Cuenta</p>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full flex items-center gap-3 px-6 py-4 text-sm font-bold text-red-500 hover:bg-red-50 transition-colors border-t border-slate-100 mt-2"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Cerrar sesión
          </button>
        </div>

      </main>
    </div>
  );
}
