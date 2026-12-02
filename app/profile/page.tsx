"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import { apiFetch } from "@/utils/apiFetch";
import { useLanguage, useT, type Locale } from "@/context/LanguageContext";
import { usePlan } from "@/context/PlanContext";
import { useProUpgrade } from "@/context/ProUpgradeContext";

interface Statement {
  id: string;
  bank_name: string;
  last_four_digits: string;
  due_date: string;
  amount_due: string;
  currency: string;
  payment_status: "PENDING" | "MINIMUM_PAID" | "FULLY_PAID";
}


function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-4">{children}</p>
  );
}

function InfoField({ label, value, editable, onEdit }: {
  label: string; value: string; editable?: boolean; onEdit?: () => void;
}) {
  const t = useT();
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-slate-50 last:border-0">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-0.5">{label}</p>
        <p className="text-slate-800 font-bold text-sm">{value}</p>
      </div>
      {editable && (
        <button
          onClick={onEdit}
          className="text-navy text-xs font-black hover:underline flex-shrink-0 ml-4"
        >
          {t("profile.edit")}
        </button>
      )}
    </div>
  );
}

const LANG_OPTIONS: { value: Locale; flag: string; label: string }[] = [
  { value: "es", flag: "🇦🇷", label: "Español" },
  { value: "en", flag: "🇺🇸", label: "English" },
  { value: "pt", flag: "🇧🇷", label: "Português" },
];

function maskDni(value: string | null | undefined): string {
  if (!value) return "";
  const cleaned = value.trim();
  if (!cleaned) return "";
  if (cleaned.includes("*")) return cleaned;
  if (cleaned.length <= 3) return "***";
  return "*".repeat(cleaned.length - 3) + cleaned.slice(-3);
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { locale, setLocale } = useLanguage();
  const t = useT();
  const { effectivePlan, trialDaysLeft, isFree } = usePlan();
  const showUpgrade = useProUpgrade();

  const [statements, setStatements] = useState<Statement[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [tempName, setTempName] = useState("");
  const [dni, setDni] = useState("");
  const [hasDni, setHasDni] = useState(false);
  const [editingDni, setEditingDni] = useState(false);
  const [tempDni, setTempDni] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailStatusLoaded, setGmailStatusLoaded] = useState(false);
  const [gmailLastSync, setGmailLastSync] = useState<string | null>(null);
  const [gmailSyncing, setGmailSyncing] = useState(false);
  const [gmailSyncResult, setGmailSyncResult] = useState<string | null>(null);
  const [gmailSyncsRemaining, setGmailSyncsRemaining] = useState<number | null>(null);
  const [gmailDailyLimit, setGmailDailyLimit] = useState<number>(8);

  const gmailFeatureAvailable = !isFree;
  const gmailFeatureConnected = gmailConnected && gmailFeatureAvailable;

  useEffect(() => {
    if (session?.user?.name) setDisplayName(session.user.name);
  }, [session]);

  useEffect(() => {
    if (!session?.user?.id) return;
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/${session.user.id}/profile`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return;
        if (data.name) {
          setDisplayName(data.name);
        } else if (session.user?.name) {
          // Name exists in session (from Google) but not in DB yet — persist it
          saveProfile({ name: session.user.name });
        }
        if (data.dni) {
          setDni(maskDni(data.dni));
        } else {
          setDni("");
        }
        setHasDni(Boolean(data.has_dni ?? data.dni));
      })
      .catch(() => {});
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps

  function saveProfile(updates: { name?: string; dni?: string }) {
    if (!session?.user?.id) return;
    setSavingProfile(true);
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/${session.user.id}/profile`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data) return;
        if (updates.name !== undefined && data.name) setDisplayName(data.name);
        if (updates.dni  !== undefined) {
          const masked = maskDni(data.dni);
          setDni(masked);
          setHasDni(Boolean(data.has_dni ?? masked));
        }
      })
      .catch(() => {})
      .finally(() => setSavingProfile(false));
  }

  useEffect(() => {
    if (!session?.user?.id) return;
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/statements/user/${session.user.id}`)
      .then(r => r.json())
      .then(data => setStatements(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoadingStats(false));
  }, [session]);

  useEffect(() => {
    if (!session?.user?.id) return;
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/status`)
      .then(r => r.json())
      .then(data => {
        setGmailConnected(data.connected);
        setGmailLastSync(data.last_sync_at ?? null);
        if (typeof data.syncs_remaining === "number") setGmailSyncsRemaining(data.syncs_remaining);
        if (typeof data.sync_daily_limit === "number") setGmailDailyLimit(data.sync_daily_limit);
      })
      .catch(() => {})
      .finally(() => setGmailStatusLoaded(true));
  }, [session]);

  function connectGmail() {
    if (!session?.user?.id) return;
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/auth-url`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => { if (data?.url) window.location.href = data.url; })
      .catch(() => {});
  }

  function disconnectGmail() {
    if (!session?.user?.id) return;
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/disconnect`, {
      method: "DELETE",
    })
      .then(() => { setGmailConnected(false); setGmailLastSync(null); setGmailSyncResult(null); })
      .catch(() => {});
  }

  function syncGmail() {
    if (!session?.user?.id) return;
    setGmailSyncing(true);
    setGmailSyncResult(null);
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/sync`, {
      method: "POST",
    })
      .then(r => r.json())
      .then(data => {
        setGmailLastSync(new Date().toISOString());
        const pending = data.manual_required?.length ?? 0;
        if (data.processed > 0) {
          const base = data.processed === 1 ? t("upload.syncImportedOne") : t("upload.syncImportedMany", { n: data.processed });
          setGmailSyncResult(pending > 0 ? `${base} · ${pending} pendiente${pending > 1 ? "s" : ""} en la pestaña Pendientes` : base);
        } else if (pending > 0) {
          setGmailSyncResult(`${pending} email${pending > 1 ? "s" : ""} requiere${pending > 1 ? "n" : ""} descarga manual — revisá la pestaña Pendientes en Notificaciones`);
        } else {
          setGmailSyncResult(t("upload.syncNoNew"));
        }
      })
      .then(() => {
        // Refresh sync counter after successful sync
        apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/status`)
          .then(r => r.json())
          .then(d => { if (typeof d.syncs_remaining === "number") setGmailSyncsRemaining(d.syncs_remaining); })
          .catch(() => {});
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
        <div className="w-10 h-10 border-4 border-navy border-t-transparent rounded-full animate-spin" />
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
          className="flex items-center gap-1.5 text-text-secondary hover:text-slate-700 text-sm font-bold transition-colors"
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          {t("profile.back")}
        </button>

        {/* ── Avatar card ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-navy to-navy-3" />
          <div className="px-8 pb-8">
            <div className="-mt-10 mb-5">
              {session.user?.image ? (
                <img src={session.user.image} alt="" className="w-20 h-20 rounded-2xl object-cover border-4 border-white shadow-lg" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-cyan flex items-center justify-center border-4 border-white shadow-lg">
                  <span className="text-navy font-black text-3xl">{initial}</span>
                </div>
              )}
            </div>
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-black text-slate-800 leading-tight">{displayName || "Usuario"}</h1>
                <p className="text-text-secondary text-sm mt-0.5">{session.user?.email}</p>
              </div>
              {effectivePlan === "TRIAL" ? (
                <span className="mt-1 text-xs font-black uppercase tracking-widest px-2.5 py-1 rounded-xl bg-cyan/20 text-navy">
                  {trialDaysLeft !== null
                    ? t("paywall.trialActive", { n: trialDaysLeft })
                    : t("paywall.trialBadge")}
                </span>
              ) : effectivePlan === "PREMIUM" ? (
                <span className="mt-1 text-xs font-black uppercase tracking-widest px-2.5 py-1 rounded-xl bg-amber-100 text-amber-700">
                  {t("profile.planPro")}
                </span>
              ) : (
                <span className="mt-1 text-xs font-black uppercase tracking-widest px-2.5 py-1 rounded-xl bg-slate-100 text-text-secondary">
                  {t("profile.freePlan")}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── Información personal ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>{t("profile.personalInfo")}</SectionTitle>

          {editingName ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-text-secondary mb-1.5">
                  {t("profile.displayName")}
                </label>
                <input
                  autoFocus
                  type="text"
                  value={tempName}
                  onChange={e => setTempName(e.target.value)}
                  maxLength={50}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-slate-800 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy transition-all"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditingName(false); }}
                  className="flex-1 border border-slate-200 text-slate-500 font-bold py-2.5 rounded-2xl text-sm hover:bg-slate-50 transition-all"
                >
                  {t("common.cancel")}
                </button>
                <button
                  onClick={() => {
                    if (tempName.trim()) {
                      saveProfile({ name: tempName.trim() });
                    }
                    setEditingName(false);
                  }}
                  disabled={savingProfile}
                  className="flex-1 bg-navy text-white font-black py-2.5 rounded-2xl text-sm hover:bg-navy-2 transition-all disabled:opacity-50"
                >
                  {t("profile.save")}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <InfoField
                label={t("profile.nameLabel")}
                value={displayName || "—"}
                editable
                onEdit={() => { setTempName(displayName); setEditingName(true); }}
              />
              <InfoField label={t("profile.emailLabel")} value={session.user?.email ?? "—"} />
              <InfoField
                label={t("profile.accessProvider")}
                value="Google"
              />

              {/* DNI */}
              {editingDni ? (
                <div className="py-3.5 space-y-3">
                  <div>
                    <label htmlFor="profile-dni-input" className="block text-xs font-black uppercase tracking-widest text-text-secondary mb-1.5">
                      {t("profile.dniLabel")}
                    </label>
                    {hasDni && dni && (
                      <p className="text-xs text-text-secondary font-bold mb-1.5">
                        {t("profile.dniCurrent", { value: dni })}
                      </p>
                    )}
                    <input
                      id="profile-dni-input"
                      autoFocus
                      type="text"
                      inputMode="numeric"
                      value={tempDni}
                      onChange={e => setTempDni(e.target.value.replace(/\D/g, ""))}
                      maxLength={11}
                      placeholder={hasDni ? t("profile.dniNewPlaceholder") : t("profile.dniPlaceholder")}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-slate-800 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy transition-all"
                    />
                    <p className="text-xs text-text-secondary mt-1.5">
                      {t("profile.dniHint")}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setTempDni(""); setEditingDni(false); }}
                      className="flex-1 border border-slate-200 text-slate-500 font-bold py-2.5 rounded-2xl text-sm hover:bg-slate-50 transition-all"
                    >
                      {t("common.cancel")}
                    </button>
                    <button
                      onClick={() => {
                        const trimmed = tempDni.trim();
                        if (trimmed) {
                          saveProfile({ dni: trimmed });
                        }
                        setTempDni("");
                        setEditingDni(false);
                      }}
                      disabled={savingProfile || !tempDni.trim()}
                      className="flex-1 bg-navy text-white font-black py-2.5 rounded-2xl text-sm hover:bg-navy-2 transition-all disabled:opacity-50"
                    >
                      {t("profile.save")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between py-3.5">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-0.5">{t("profile.dniLabel")}</p>
                    {hasDni && dni ? (
                      <p className="text-slate-800 font-bold text-sm">
                        {dni}
                      </p>
                    ) : (
                      <p className="text-text-secondary font-bold text-sm italic">{t("profile.dniNotSet")}</p>
                    )}
                  </div>
                  <button
                    onClick={() => { setTempDni(""); setEditingDni(true); }}
                    className="text-navy text-xs font-black hover:underline flex-shrink-0 ml-4"
                  >
                    {hasDni ? t("profile.edit") : t("profile.add")}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Gmail ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>{t("profile.autoImport")}</SectionTitle>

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
                {gmailFeatureConnected && (
                  <span className="text-xs font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                    {t("profile.connected")}
                  </span>
                )}
              </div>
              <p className="text-xs text-text-secondary leading-relaxed">
                {!gmailStatusLoaded || (gmailConnected && isFree)
                  ? null
                  : gmailConnected
                    ? t("profile.gmailConnectedDesc")
                    : t("profile.gmailDisconnectedDesc")}
              </p>
              {gmailFeatureConnected && gmailLastSync && (
                <p className="text-xs text-text-secondary font-bold mt-1">
                  {t("profile.lastSync", { date: new Date(gmailLastSync).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" }) })}
                </p>
              )}
              {gmailFeatureConnected && gmailSyncsRemaining !== null && (
                <div className="flex items-center gap-1.5 mt-2">
                  {/* Progress dots */}
                  <div className="flex gap-0.5">
                    {Array.from({ length: gmailDailyLimit }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-1.5 h-1.5 rounded-full ${
                          i < gmailSyncsRemaining ? "bg-cyan" : "bg-white/20"
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-xs font-black ${gmailSyncsRemaining === 0 ? "text-red-400" : gmailSyncsRemaining <= 2 ? "text-amber-400" : "text-text-secondary-navy"}`}>
                    {gmailSyncsRemaining === 0
                      ? "Límite diario alcanzado"
                      : `${gmailSyncsRemaining} de ${gmailDailyLimit} sync${gmailSyncsRemaining === 1 ? "" : "s"} restantes hoy`}
                  </p>
                </div>
              )}
              {gmailSyncResult && (
                <p className="text-xs font-bold mt-2 text-navy">{gmailSyncResult}</p>
              )}
            </div>
          </div>

          {gmailStatusLoaded && <div className="flex gap-2 mt-4">
            {gmailFeatureConnected ? (
              <>
                <button
                  onClick={syncGmail}
                  disabled={gmailSyncing}
                  className="flex-1 flex items-center justify-center gap-2 bg-navy text-white font-black py-2.5 rounded-2xl text-sm hover:bg-navy-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {gmailSyncing ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <polyline points="23 4 23 10 17 10"/>
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                    </svg>
                  )}
                  {gmailSyncing ? t("profile.syncing") : t("profile.syncNow")}
                </button>
                <button
                  onClick={disconnectGmail}
                  className="px-4 py-2.5 rounded-2xl border border-slate-200 text-text-secondary text-sm font-bold hover:bg-slate-50 hover:text-red-400 transition-all"
                >
                  {t("profile.disconnect")}
                </button>
              </>
            ) : (
              <button
                onClick={() => isFree ? showUpgrade("plans.proF2") : connectGmail()}
                className={`w-full flex items-center justify-center gap-2 font-black py-2.5 rounded-2xl text-sm transition-all ${
                  isFree
                    ? "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    : "bg-navy text-white hover:bg-navy-2"
                }`}
              >
                {isFree ? (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                    {gmailConnected ? t("profile.upgradeCta") : t("profile.connect")}
                    <span className="text-xs font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-600 ml-0.5">Pro</span>
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                      <polyline points="22,6 12,13 2,6"/>
                    </svg>
                    {t("profile.connect")}
                  </>
                )}
              </button>
            )}
          </div>}
        </div>

        {/* ── Suscripción ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>{t("profile.subscription")}</SectionTitle>

          <div className="space-y-3">

            {/* Trial card — full detail */}
            {effectivePlan === "TRIAL" && (
              <div className="rounded-2xl overflow-hidden border-2 border-navy/20">
                {/* Header */}
                <div className="bg-gradient-to-br from-navy to-navy-3 px-4 pt-4 pb-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase tracking-widest text-text-secondary-navy">{t("paywall.trialBadge")}</span>
                      <span className="text-xs font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-cyan/20 text-cyan">
                        {t("profile.planActive")}
                      </span>
                    </div>
                    {trialDaysLeft !== null && (
                      <span className="text-xs font-black text-text-secondary-navy">{t("plans.trialTagline", { n: trialDaysLeft })}</span>
                    )}
                  </div>
                  <p className="text-white font-black text-base leading-tight">{t("plans.trialHasAll")}</p>
                </div>

                {/* Pro features available NOW */}
                <div className="bg-white px-4 py-3">
                  <ul className="space-y-2">
                    {(["plans.proF2","plans.proF3","plans.proF4","plans.proF5","plans.proF6"] as string[]).map(key => (
                      <li key={key} className="flex items-center gap-2.5 text-xs text-slate-700">
                        <div className="w-5 h-5 rounded-lg bg-cyan/15 flex items-center justify-center flex-shrink-0">
                          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-navy" strokeWidth="3" strokeLinecap="round">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        </div>
                        <span className="font-bold">{t(key)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* What they'll lose */}
                <div className="bg-slate-50 px-4 py-3 border-t border-slate-100">
                  <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-2">
                    {t("plans.trialWillLose")}
                  </p>
                  <ul className="space-y-1.5">
                    {(["plans.freeL1","plans.freeL2","plans.freeL3","plans.freeL4"] as string[]).map(key => (
                      <li key={key} className="flex items-start gap-2 text-xs text-text-secondary">
                        <svg className="w-3.5 h-3.5 text-red-300 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                        </svg>
                        {t(key)}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-text-secondary mt-2 pt-2 border-t border-slate-200 font-semibold">
                    {t("plans.trialAfterLabel")}
                  </p>
                </div>
              </div>
            )}

            {/* Free plan card — only shown when FREE (not during TRIAL, trial card covers it) */}
            {effectivePlan === "FREE" && (
              <div className="rounded-2xl border-2 border-navy bg-navy/[0.03] p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-black text-base leading-tight text-navy">{t("plans.freeName")}</p>
                    <p className="text-xl font-black mt-0.5 text-navy">{t("plans.noCost")}</p>
                  </div>
                  <span className="text-xs font-black uppercase tracking-widest px-2.5 py-1 rounded-xl bg-cyan/20 text-navy flex-shrink-0">
                    {t("plans.currentBadge")}
                  </span>
                </div>

                <ul className="space-y-1.5">
                  {(["plans.freeF1","plans.freeF2","plans.freeF3","plans.freeF4","plans.freeF5"] as string[]).map(key => (
                    <li key={key} className="flex items-start gap-2 text-xs text-slate-600">
                      <svg className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-navy" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      {t(key)}
                    </li>
                  ))}
                </ul>

                <ul className="space-y-1.5 mt-2.5 pt-2.5 border-t border-slate-100">
                  {(["plans.freeL1","plans.freeL2","plans.freeL3","plans.freeL4"] as string[]).map(key => (
                    <li key={key} className="flex items-start gap-2 text-xs text-text-secondary">
                      <svg className="w-3.5 h-3.5 text-slate-200 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                      {t(key)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Pro plan card */}
            <div className={`rounded-2xl border-2 p-4 transition-all ${
              effectivePlan === "PREMIUM"
                ? "border-navy bg-navy/[0.03]"
                : "border-slate-100 bg-slate-50/60 opacity-75"
            }`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className={`font-black text-base leading-tight ${effectivePlan === "PREMIUM" ? "text-navy" : "text-slate-500"}`}>
                    {t("plans.proName")}
                  </p>
                  <p className={`text-sm font-bold mt-0.5 ${effectivePlan === "PREMIUM" ? "text-navy" : "text-text-secondary"}`}>
                    {t("plans.pricePerMonth")}
                  </p>
                </div>
                {effectivePlan === "PREMIUM" ? (
                  <span className="text-xs font-black uppercase tracking-widest px-2.5 py-1 rounded-xl bg-cyan/20 text-navy flex-shrink-0">
                    {t("plans.currentBadge")}
                  </span>
                ) : (
                  <span className="text-xs font-black uppercase tracking-widest px-2.5 py-1 rounded-xl bg-slate-100 text-text-secondary flex-shrink-0">
                    {t("plans.soonBadge")}
                  </span>
                )}
              </div>

              <ul className="space-y-1.5">
                {(["plans.proF1","plans.proF2","plans.proF3","plans.proF4","plans.proF5","plans.proF6"] as string[]).map(key => (
                  <li key={key} className="flex items-start gap-2 text-xs text-slate-500">
                    <svg className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                    {t(key)}
                  </li>
                ))}
              </ul>
            </div>

            {/* Upgrade CTA */}
            <button
              disabled
              className="w-full flex items-center justify-center gap-2 bg-slate-100 text-text-secondary font-black py-3.5 rounded-2xl text-sm cursor-not-allowed select-none"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              {t("plans.upgradeComingSoon")}
            </button>

          </div>
        </div>

        {/* ── Resumen de cuenta ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>{t("profile.accountSummary")}</SectionTitle>
          {loadingStats ? (
            <div className="flex justify-center py-6">
              <div className="w-6 h-6 border-2 border-navy border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-1">{t("profile.registeredCards")}</p>
                <p className="font-black text-2xl text-slate-800">{stats.uniqueCards}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-1">{t("profile.pendingPayment")}</p>
                <p className={`font-black text-2xl ${stats.pendingCards > 0 ? "text-red-500" : "text-slate-800"}`}>
                  {stats.pendingCards}
                </p>
              </div>
              {Object.entries(stats.totalsByCurrency).map(([cur, amt]) => (
                <div key={cur} className="col-span-2 rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-1">{t("profile.totalPending", { currency: cur })}</p>
                  <p className="font-black text-2xl text-slate-800">{fmtMoney(amt, cur)}</p>
                </div>
              ))}
              {Object.keys(stats.totalsByCurrency).length === 0 && (
                <div className="col-span-2 py-4 text-center text-text-secondary font-bold text-sm">{t("profile.noDebt")}</div>
              )}
            </div>
          )}
        </div>

        {/* ── Idioma ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <SectionTitle>{t("profile.language")}</SectionTitle>
          <div className="flex gap-2 flex-wrap">
            {LANG_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setLocale(opt.value)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold border-2 transition-all ${
                  locale === opt.value
                    ? "border-navy bg-navy/5 text-navy"
                    : "border-slate-100 text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span className="text-base leading-none">{opt.flag}</span>
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Cuenta / Cerrar sesión ── */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <p className="text-xs font-black uppercase tracking-widest text-text-secondary px-6 pt-5 pb-1">{t("profile.account")}</p>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full flex items-center gap-3 px-6 py-4 text-sm font-bold text-red-500 hover:bg-red-50 transition-colors border-t border-slate-100 mt-2"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            {t("profile.logout")}
          </button>
        </div>

      </main>
    </div>
  );
}
