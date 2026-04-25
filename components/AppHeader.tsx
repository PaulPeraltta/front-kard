"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

type TotalsByCurrency = Record<string, number>;

interface AppHeaderProps {
  totals?: TotalsByCurrency;
}

const NAV = [
  { href: "/",      label: "Inicio" },
  { href: "/cards", label: "Tarjetas" },
];

const formatTotal = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

export default function AppHeader({ totals }: AppHeaderProps) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const userId = (session?.user as { id?: string })?.id;

  useEffect(() => {
    if (!userId) return;
    const poll = async () => {
      try {
        const res = await fetch(`${API}/api/v1/notifications/unread-count?user_id=${userId}`);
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

  const totalEntries = totals ? Object.entries(totals) : [];

  return (
    <header className="bg-[#090957] shadow-xl sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-6 md:px-12 py-3 flex items-center gap-5">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
          <img src="/logo_transparent.png" alt="Kard" className="h-16 w-22 object-contain" />
          {/* <span className="text-white font-black text-xl tracking-tight leading-none">Kard</span> */}
        </Link>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Nav */}
        {session && (
          <nav className="hidden sm:flex items-center gap-1">
            {NAV.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-black px-3 py-2 rounded-xl transition-all ${
                  pathname === item.href
                    ? "text-[#5ce1e6]"
                    : "text-white/55 hover:text-white hover:bg-white/10"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        {/* Bell */}
        {session && (
          <Link
            href="/notifications"
            className="relative flex items-center justify-center w-9 h-9 rounded-xl hover:bg-white/10 transition-all flex-shrink-0"
            aria-label="Notificaciones"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 5 2 7 3 8H3c1-1 3-3 3-8"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            {unread > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center px-0.5 leading-none">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
        )}

        {/* Totals */}
        {session && totalEntries.length > 0 && (
          <div className="hidden sm:flex flex-col items-start gap-0">
            <p className="text-white/35 text-[8px] font-black uppercase tracking-widest leading-none mb-1">Total</p>
            {totalEntries.map(([currency, amount]) => (
              <p key={currency} className="text-white font-black text-sm leading-tight">
                {formatTotal(amount, currency)}
              </p>
            ))}
          </div>
        )}

        {/* User menu */}
        {session ? (
          <div className="relative flex-shrink-0">
            <button
              onClick={() => setOpen(v => !v)}
              className="flex items-center gap-2 pl-2 pr-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition-all"
            >
              {session.user?.image ? (
                <img
                  src={session.user.image}
                  className="w-7 h-7 rounded-full object-cover"
                  alt=""
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#5ce1e6] flex items-center justify-center text-[#090957] font-black text-xs flex-shrink-0">
                  {(session.user?.name ?? session.user?.email ?? "U").charAt(0).toUpperCase()}
                </div>
              )}
              <svg
                width="12" height="12" viewBox="0 0 24 24"
                fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"
                className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
              >
                <path d="m6 9 6 6 6-6"/>
              </svg>
            </button>

            {open && (
              <>
                {/* Backdrop */}
                <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                {/* Dropdown */}
                <div className="absolute right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-2xl shadow-black/15 border border-slate-100 overflow-hidden min-w-[200px]">
                  {/* User info */}
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-slate-800 font-black text-sm leading-tight truncate">
                      {session.user?.name ?? "Usuario"}
                    </p>
                    <p className="text-slate-400 text-xs truncate mt-0.5">
                      {session.user?.email}
                    </p>
                  </div>

                  {/* Profile */}
                  <Link
                    href="/profile"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <circle cx="12" cy="8" r="4"/>
                      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                    </svg>
                    Perfil
                  </Link>

                  {/* Mobile nav items */}
                  <div className="sm:hidden border-t border-slate-100">
                    {NAV.map(item => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-3 px-4 py-3 text-sm font-black transition-colors ${
                          pathname === item.href
                            ? "text-[#5ce1e6] bg-[#090957]/5"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>

                  {/* Logout */}
                  <div className="border-t border-slate-100">
                    <button
                      onClick={() => { setOpen(false); signOut({ callbackUrl: "/login" }); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                        <polyline points="16 17 21 12 16 7"/>
                        <line x1="21" y1="12" x2="9" y2="12"/>
                      </svg>
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <Link
            href="/login"
            className="text-white font-black text-sm px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition-all"
          >
            Iniciar sesión
          </Link>
        )}

      </div>
    </header>
  );
}
