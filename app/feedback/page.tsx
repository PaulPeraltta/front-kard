"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import AppHeader from "@/components/AppHeader";
import Link from "next/link";
import { useT } from "@/context/LanguageContext";
import { formatRateLimitMessage } from "@/utils/rateLimit";

const API = process.env.NEXT_PUBLIC_API_URL;

const TYPES = [
  { value: "bug",        label: "🐛 Algo no funciona" },
  { value: "suggestion", label: "💡 Tengo una sugerencia" },
  { value: "question",   label: "❓ Tengo una pregunta" },
  { value: "other",      label: "💬 Otro" },
];

export default function FeedbackPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const t = useT();

  const [type,    setType]    = useState("bug");
  const [message, setMessage] = useState("");
  const [name,    setName]    = useState(user?.name  ?? "");
  const [email,   setEmail]   = useState(user?.email ?? "");
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/v1/feedback/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, type, message }),
      });
      if (res.status === 429) {
        setError(formatRateLimitMessage(res.headers.get("retry-after"), t));
        return;
      }
      if (!res.ok) throw new Error();
      setSent(true);
    } catch {
      setError("No se pudo enviar. Intentá de nuevo en unos minutos.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AppHeader />

      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-10">

        <Link href="/" className="inline-flex items-center gap-1.5 text-text-secondary text-sm font-bold mb-8 hover:text-slate-700 transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          Volver
        </Link>

        {sent ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-10 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round">
                <path d="M20 6 9 17l-5-5"/>
              </svg>
            </div>
            <h2 className="text-xl font-black text-slate-800 mb-2">¡Gracias por tu feedback!</h2>
            <p className="text-text-secondary text-sm font-bold">Lo leemos todo y nos ayuda a mejorar Kard.</p>
            <Link
              href="/"
              className="inline-block mt-6 px-6 py-2.5 bg-navy text-white text-sm font-black rounded-2xl hover:bg-navy-2 transition-all"
            >
              Volver al inicio
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8">
            <h1 className="text-2xl font-black text-slate-800 mb-1">Contanos tu experiencia</h1>
            <p className="text-text-secondary text-sm font-bold mb-8">Tu feedback nos ayuda a hacer Kard mejor. Leemos cada mensaje.</p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">

              {/* Type */}
              <div>
                <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">¿De qué se trata?</p>
                <div className="grid grid-cols-2 gap-2">
                  {TYPES.map(t => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setType(t.value)}
                      className={`px-3 py-2.5 rounded-2xl text-sm font-bold text-left transition-all ${
                        type === t.value
                          ? "bg-navy text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message */}
              <div>
                <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Tu mensaje</p>
                <textarea
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Contanos qué pasó, qué esperabas que pasara, o qué mejorarías..."
                  rows={5}
                  required
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 font-bold placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-navy resize-none transition-colors"
                  style={{ WebkitUserSelect: "text", userSelect: "text" }}
                />
              </div>

              {/* Name + Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Tu nombre <span className="normal-case font-normal text-text-secondary">(opcional)</span></p>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Ej: Juan"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm text-slate-700 font-bold placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-navy transition-colors"
                    style={{ WebkitUserSelect: "text", userSelect: "text" }}
                  />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Tu email <span className="normal-case font-normal text-text-secondary">(opcional)</span></p>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="para responderte"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm text-slate-700 font-bold placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-navy transition-colors"
                    style={{ WebkitUserSelect: "text", userSelect: "text" }}
                  />
                </div>
              </div>

              {error && (
                <p className="text-red-500 text-sm font-bold">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading || !message.trim()}
                className="w-full py-3 bg-navy hover:bg-navy-2 disabled:opacity-40 text-white font-black text-sm rounded-2xl transition-all active:scale-[0.98]"
              >
                {loading ? "Enviando..." : "Enviar feedback →"}
              </button>

            </form>
          </div>
        )}
      </main>
    </div>
  );
}
