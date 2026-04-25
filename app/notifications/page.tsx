"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";

const API = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

interface NotificationItem {
  id: string;
  type: "IMPORTED" | "MANUAL_REQUIRED";
  title: string;
  body: string | null;
  url: string | null;
  is_read: boolean;
  created_at: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "ahora";
  if (mins < 60) return `hace ${mins} min`;
  const hs = Math.floor(mins / 60);
  if (hs < 24) return `hace ${hs} h`;
  const days = Math.floor(hs / 24);
  return `hace ${days} día${days !== 1 ? "s" : ""}`;
}

export default function NotificationsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<"notificaciones" | "pendientes">("notificaciones");
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  // id of pending notification that was just opened → show "Listo" button
  const [justOpened, setJustOpened] = useState<string | null>(null);

  const userId = (session?.user as { id?: string })?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/notifications?user_id=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.notifications);
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    load();
  }, [load]);

  // Mark visible imported notifications as read on mount / tab switch
  useEffect(() => {
    if (!userId || items.length === 0 || tab !== "notificaciones") return;
    const unread = items.filter(n => n.type === "IMPORTED" && !n.is_read);
    if (unread.length === 0) return;
    Promise.all(
      unread.map(n =>
        fetch(`${API}/api/v1/notifications/${n.id}/read?user_id=${userId}`, { method: "PATCH" })
      )
    ).then(() => {
      setItems(prev => prev.map(n =>
        n.type === "IMPORTED" && !n.is_read ? { ...n, is_read: true } : n
      ));
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, userId, items.length]);

  function typeMatches(type: string, t: typeof tab) {
    if (t === "notificaciones") return type === "IMPORTED";
    return type === "MANUAL_REQUIRED";
  }

  const visible = items.filter(n => typeMatches(n.type, tab));
  const unreadImported = items.filter(n => n.type === "IMPORTED" && !n.is_read).length;
  const unreadPending  = items.filter(n => n.type === "MANUAL_REQUIRED" && !n.is_read).length;

  async function handleDelete(id: string) {
    if (!userId) return;
    await fetch(`${API}/api/v1/notifications/${id}?user_id=${userId}`, { method: "DELETE" });
    setItems(prev => prev.filter(n => n.id !== id));
    if (justOpened === id) setJustOpened(null);
  }

  async function handlePendingClick(n: NotificationItem) {
    if (!userId) return;
    if (!n.is_read) {
      await fetch(`${API}/api/v1/notifications/${n.id}/read?user_id=${userId}`, { method: "PATCH" });
      setItems(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x));
    }
    setJustOpened(n.id);
    if (n.url) window.open(n.url, "_blank", "noopener");
  }

  if (status === "loading") return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <AppHeader />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8">
        <h1 className="text-2xl font-black text-slate-800 mb-6">Notificaciones</h1>

        {/* Tabs */}
        <div className="flex gap-1 bg-white border border-slate-200 rounded-2xl p-1 mb-6">
          {(["notificaciones", "pendientes"] as const).map(t => {
            const badge = t === "notificaciones" ? unreadImported : unreadPending;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-black transition-all ${
                  tab === t
                    ? "bg-[#090957] text-white shadow"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {t === "notificaciones" ? "Notificaciones" : "Pendientes"}
                {badge > 0 && (
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none ${
                    tab === t ? "bg-white/20 text-white" : "bg-red-100 text-red-600"
                  }`}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <svg className="animate-spin w-6 h-6 text-[#090957]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
              {tab === "notificaciones" ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M6 8a6 6 0 0 1 12 0c0 5 2 7 3 8H3c1-1 3-3 3-8"/>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M9 11l3 3L22 4"/>
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                </svg>
              )}
            </div>
            <p className="text-slate-400 font-bold text-sm">
              {tab === "notificaciones" ? "No hay notificaciones aún" : "No hay pendientes"}
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {visible.map(n => (
              <li key={n.id}>
                {tab === "pendientes" ? (
                  <div className={`rounded-2xl border transition-all ${
                    n.is_read ? "bg-white border-slate-100" : "bg-amber-50 border-amber-200"
                  }`}>
                    {/* Main row */}
                    <button
                      onClick={() => handlePendingClick(n)}
                      className="w-full text-left flex items-start gap-4 px-4 pt-4 pb-3 hover:opacity-80 transition-opacity"
                    >
                      <PendingIcon />
                      <NotifContent n={n} />
                      <ExternalLinkIcon />
                    </button>

                    {/* Actions row */}
                    <div className="flex items-center justify-between px-4 pb-3 gap-2">
                      {justOpened === n.id ? (
                        <button
                          onClick={() => handleDelete(n.id)}
                          className="flex items-center gap-1.5 text-xs font-black text-green-600 bg-green-50 hover:bg-green-100 px-3 py-1.5 rounded-xl transition-all"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                          Listo, lo descargué
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        onClick={() => handleDelete(n.id)}
                        className="flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-red-500 transition-colors px-2 py-1.5 rounded-xl hover:bg-red-50"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                        Borrar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={`flex items-start gap-4 px-4 py-4 rounded-2xl border ${
                    n.is_read ? "bg-white border-slate-100" : "bg-blue-50 border-blue-200"
                  }`}>
                    <ImportedIcon />
                    <NotifContent n={n} />
                    <button
                      onClick={() => handleDelete(n.id)}
                      className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full text-slate-300 hover:text-red-400 hover:bg-red-50 transition-all mt-0.5"
                      title="Borrar"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

function NotifContent({ n }: { n: NotificationItem }) {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <p className="font-black text-slate-800 text-sm leading-tight">{n.title}</p>
        <span className="text-xs text-slate-400 flex-shrink-0">{timeAgo(n.created_at)}</span>
      </div>
      {n.body && <p className="text-slate-500 text-xs mt-0.5 leading-snug">{n.body}</p>}
    </div>
  );
}

function ImportedIcon() {
  return (
    <div className="w-9 h-9 rounded-xl bg-[#090957]/10 flex items-center justify-center flex-shrink-0">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#090957" strokeWidth="2" strokeLinecap="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="9" y1="15" x2="15" y2="15"/>
        <line x1="9" y1="11" x2="15" y2="11"/>
      </svg>
    </div>
  );
}

function PendingIcon() {
  return (
    <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
    </div>
  );
}

function ExternalLinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" className="flex-shrink-0 mt-1">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/>
      <line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  );
}
