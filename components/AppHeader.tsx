"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect } from "react";
import { useT } from "../context/LanguageContext";
import { apiFetch } from "@/utils/apiFetch";

const API = process.env.NEXT_PUBLIC_API_URL;

type TotalsByCurrency = Record<string, number>;

const NAV_ITEMS = [
  {
    href: "/", labelKey: "nav.home",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    href: "/cards", labelKey: "nav.cards",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <rect x="2" y="5" width="20" height="14" rx="2"/>
        <line x1="2" y1="10" x2="22" y2="10"/>
      </svg>
    ),
  },
  {
    href: "/dashboard", labelKey: "nav.dashboard",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <rect x="3" y="12" width="4" height="9" rx="1"/>
        <rect x="10" y="7" width="4" height="14" rx="1"/>
        <rect x="17" y="3" width="4" height="18" rx="1"/>
      </svg>
    ),
  },
];

const formatTotal = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, {
    style: "currency", currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(amount);

export default function AppHeader() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const t = useT();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopProfileOpen, setDesktopProfileOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [totals, setTotals] = useState<TotalsByCurrency>({});

  const userId = (session?.user as { id?: string })?.id;

  // Restore last-known totals instantly to avoid flash between page navigations
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("kard_pending_totals");
      if (saved) setTotals(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setDesktopProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen && !desktopProfileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setDesktopProfileOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, desktopProfileOpen]);

  useEffect(() => {
    if (!userId) return;
    const poll = async () => {
      try {
        const res = await apiFetch(`${API}/api/v1/notifications/unread-count`);
        if (res.ok) {
          const d = await res.json();
          setUnread(d.unread ?? 0);
        }
      } catch {}
    };
    poll();
    const id = setInterval(poll, 60_000);
    return () => clearInterval(id);
  }, [userId]);

  // Fetch totals independently so every page shows the same header
  useEffect(() => {
    if (!userId) return;
    apiFetch(`${API}/api/v1/statements/user/${userId}`)
      .then(r => r.ok ? r.json() : [])
      .then((data: any[]) => {
        if (!Array.isArray(data)) return;
        const pending = data.filter(s => s.payment_status !== "FULLY_PAID");
        const acc: TotalsByCurrency = {};
        for (const s of pending) {
          acc[s.currency] = (acc[s.currency] ?? 0) + parseFloat(s.amount_due);
        }
        try { sessionStorage.setItem("kard_pending_totals", JSON.stringify(acc)); } catch {}
        setTotals(acc);
      })
      .catch(() => {});
  }, [userId, pathname]);

  const totalEntries = totals ? Object.entries(totals) : [];
  const initials = (session?.user?.name ?? session?.user?.email ?? "U").charAt(0).toUpperCase();

  return (
    <header className="bg-navy shadow-xl sticky top-0 z-30">

      {/* ── Main bar ── */}
      <div className="max-w-6xl mx-auto px-6 md:px-12 py-3 flex items-center gap-3">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
          <img src="/logo_transparent.png" alt="Kard" className="h-16 w-22 object-contain" />
        </Link>

        <div className="flex-1" />

        {/* Desktop nav */}
        {session && (
          <nav className="hidden sm:flex items-center gap-1">
            {NAV_ITEMS.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-black px-3 py-2 rounded-xl transition-all ${
                  pathname === item.href
                    ? "text-cyan"
                    : "text-text-secondary-navy hover:text-white hover:bg-white/10"
                }`}
              >
                {t(item.labelKey)}
              </Link>
            ))}
          </nav>
        )}

        {/* Bell */}
        {session && (
          <Link
            href="/notifications"
            className="relative flex items-center justify-center w-9 h-9 rounded-xl hover:bg-white/10 transition-all flex-shrink-0"
            aria-label={t("nav.notifications")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 5 2 7 3 8H3c1-1 3-3 3-8"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            {unread > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white text-xs font-black rounded-full flex items-center justify-center px-0.5 leading-none">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
        )}

        {/* Desktop: totals + avatar dropdown */}
        {session && (
          <>
            {totalEntries.length > 0 && (
              <div className="hidden sm:flex flex-col items-start gap-0">
                <p className="text-text-secondary-navy text-xs font-black uppercase tracking-widest leading-none mb-1">Total</p>
                {totalEntries.map(([currency, amount]) => (
                  <p key={currency} className="text-white font-black text-sm leading-tight">
                    {formatTotal(amount, currency)}
                  </p>
                ))}
              </div>
            )}

            {/* Desktop avatar + dropdown */}
            <div className="hidden sm:block relative flex-shrink-0">
              <button
                onClick={() => setDesktopProfileOpen(v => !v)}
                aria-label={t("nav.profile")}
                aria-expanded={desktopProfileOpen}
                aria-controls="desktop-profile-menu"
                className="flex items-center gap-2 pl-2 pr-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition-all"
              >
                {session.user?.image ? (
                  <img src={session.user.image} className="w-7 h-7 rounded-full object-cover" alt="" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-cyan flex items-center justify-center text-navy font-black text-xs flex-shrink-0">
                    {initials}
                  </div>
                )}
                <svg
                  width="12" height="12" viewBox="0 0 24 24"
                  fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"
                  className={`transition-transform duration-200 ${desktopProfileOpen ? "rotate-180" : ""}`}
                >
                  <path d="m6 9 6 6 6-6"/>
                </svg>
              </button>

              {desktopProfileOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setDesktopProfileOpen(false)} aria-hidden="true" />
                  <div id="desktop-profile-menu" className="absolute right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-2xl shadow-black/15 border border-slate-100 overflow-hidden min-w-[200px]">
                    <div className="px-4 py-3 border-b border-slate-100">
                      <p className="text-slate-800 font-black text-sm leading-tight truncate">{session.user?.name ?? "Usuario"}</p>
                      <p className="text-text-secondary text-xs truncate mt-0.5">{session.user?.email}</p>
                    </div>
                    <Link
                      href="/profile"
                      onClick={() => setDesktopProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                      </svg>
                      {t("nav.profile")}
                    </Link>
                    <Link
                      href="/feedback"
                      onClick={() => setDesktopProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                      </svg>
                      Feedback
                    </Link>
                    <Link
                      href="/privacy"
                      onClick={() => setDesktopProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                      </svg>
                      Privacidad
                    </Link>
                    <div className="border-t border-slate-100">
                      <button
                        onClick={() => { setDesktopProfileOpen(false); signOut({ callbackUrl: "/login" }); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                          <polyline points="16 17 21 12 16 7"/>
                          <line x1="21" y1="12" x2="9" y2="12"/>
                        </svg>
                        {t("nav.logout")}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Mobile hamburger — right side */}
            <button
              onClick={() => setMobileOpen(v => !v)}
              className="sm:hidden flex items-center justify-center w-9 h-9 rounded-xl hover:bg-white/10 transition-all flex-shrink-0"
              aria-label={mobileOpen ? t("accessibility.close") : t("accessibility.menu")}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
            >
              {mobileOpen ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="3" y1="6" x2="21" y2="6"/>
                  <line x1="3" y1="12" x2="21" y2="12"/>
                  <line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
              )}
            </button>
          </>
        )}

        {/* Not logged in */}
        {!session && (
          <Link
            href="/login"
            className="text-white font-black text-sm px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition-all"
          >
            {t("landing.login")}
          </Link>
        )}

      </div>

      {/* ── Mobile full menu ── */}
      {mobileOpen && session && (
        <>
          <div
            className="sm:hidden fixed inset-x-0 bottom-0 top-[88px] z-20 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div id="mobile-navigation" className="sm:hidden relative z-20 bg-navy border-t border-white/10">

            {/* User info */}
            <div className="flex items-center gap-3 px-6 py-4 border-b border-white/10">
              {session.user?.image ? (
                <img src={session.user.image} className="w-10 h-10 rounded-full object-cover flex-shrink-0" alt="" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-cyan flex items-center justify-center text-navy font-black text-sm flex-shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-white font-black text-sm leading-tight truncate">{session.user?.name ?? "Usuario"}</p>
                <p className="text-text-secondary-navy text-xs truncate mt-0.5">{session.user?.email}</p>
              </div>
            </div>

            {/* Totals */}
            {totalEntries.length > 0 && (
              <div className="px-6 py-3 border-b border-white/10">
                <p className="text-text-secondary-navy text-xs font-black uppercase tracking-widest mb-1.5">Total pendiente</p>
                {totalEntries.map(([currency, amount]) => (
                  <p key={currency} className="text-white font-black text-xl leading-tight">
                    {formatTotal(amount, currency)}
                  </p>
                ))}
              </div>
            )}

            {/* Nav links */}
            <div className="px-4 py-3 space-y-1 border-b border-white/10">
              {NAV_ITEMS.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-black transition-all ${
                    pathname === item.href
                      ? "text-cyan bg-white/10"
                      : "text-text-secondary-navy hover:text-white hover:bg-white/10"
                  }`}
                >
                  {item.icon}
                  {t(item.labelKey)}
                </Link>
              ))}
            </div>

            {/* Profile */}
            <div className="px-4 py-3 border-b border-white/10">
              <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-black text-text-secondary-navy hover:text-white hover:bg-white/10 transition-all"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                </svg>
                {t("nav.profile")}
              </Link>
            </div>

            {/* Feedback + Privacy */}
            <div className="px-4 py-3 border-b border-white/10 space-y-1">
              <Link
                href="/feedback"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-black text-text-secondary-navy hover:text-white hover:bg-white/10 transition-all"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                Feedback
              </Link>
              <Link
                href="/privacy"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-black text-text-secondary-navy hover:text-white hover:bg-white/10 transition-all"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                Privacidad
              </Link>
            </div>

            {/* Logout */}
            <div className="px-4 py-3">
              <button
                onClick={() => { setMobileOpen(false); signOut({ callbackUrl: "/login" }); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-black text-red-400 hover:text-red-300 hover:bg-white/10 transition-all"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                {t("nav.logout")}
              </button>
            </div>

          </div>
        </>
      )}

    </header>
  );
}
