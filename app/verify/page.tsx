"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useT } from "@/context/LanguageContext";
import { formatRateLimitMessage } from "@/utils/rateLimit";

type Status = "verifying" | "success" | "error";

const API = process.env.NEXT_PUBLIC_API_URL;

function VerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const t = useT();

  const [status, setStatus] = useState<Status>("verifying");
  const [message, setMessage] = useState("");
  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Token no encontrado.");
      return;
    }
    fetch(`${API}/api/v1/auth/verify/${encodeURIComponent(token)}`)
      .then(async res => {
        const data = await res.json().catch(() => null);
        if (res.ok) {
          setStatus("success");
        } else if (res.status === 400) {
          setStatus("error");
          setMessage(data?.detail || t("auth.verifyExpiredFallback"));
        } else {
          setStatus("error");
          setMessage(data?.detail || "Token inválido.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Error de conexión.");
      });
  }, [token, t]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = resendEmail.trim();
    if (!trimmed || resending) return;
    setResending(true);
    setResendMessage("");
    setResendError("");
    try {
      const res = await fetch(`${API}/api/v1/auth/resend-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      if (res.status === 429) {
        setResendError(formatRateLimitMessage(res.headers.get("retry-after"), t));
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setResendError(data?.detail || t("auth.resendError"));
        return;
      }
      setResendMessage(data?.message || t("auth.resendSuccess"));
    } catch {
      setResendError(t("auth.resendError"));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy flex items-center justify-center px-6 py-8">
      <div className="bg-white rounded-3xl p-10 shadow-2xl shadow-black/30 max-w-sm w-full text-center">

        {status === "verifying" && (
          <>
            <div className="w-12 h-12 rounded-full border-4 border-slate-100 border-t-navy animate-spin mx-auto mb-5" />
            <p className="text-navy font-black text-lg">Verificando tu email...</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <h2 className="text-navy font-black text-xl mb-2">¡Email verificado!</h2>
            <p className="text-slate-500 text-sm mb-8">Tu cuenta está activa. Ya podés iniciar sesión en Kard.</p>
            <Link
              href="/login"
              className="inline-block bg-navy hover:bg-navy-2 text-white font-black px-8 py-3.5 rounded-2xl transition-all shadow-lg shadow-navy/30"
            >
              Iniciar sesión →
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </div>
            <h2 className="text-navy font-black text-xl mb-2">No pudimos verificar</h2>
            <p className="text-slate-500 text-sm mb-6">{message}</p>

            {/* Resend verification form */}
            <form onSubmit={handleResend} className="text-left space-y-3 mb-6 pt-5 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-600 text-center">
                {t("auth.resendEmailPrompt")}
              </p>
              <div>
                <label htmlFor="verify-resend-email" className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1">
                  {t("auth.resendEmailLabel")}
                </label>
                <input
                  id="verify-resend-email"
                  type="email"
                  required
                  value={resendEmail}
                  onChange={e => setResendEmail(e.target.value)}
                  placeholder={t("auth.resendEmailPlaceholder")}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy/30 focus:border-navy transition-all"
                />
              </div>

              {resendMessage && (
                <p className="px-3.5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold text-center">
                  {resendMessage}
                </p>
              )}

              {resendError && (
                <p className="px-3.5 py-2.5 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold text-center">
                  {resendError}
                </p>
              )}

              <button
                type="submit"
                disabled={resending || !resendEmail.trim()}
                className="w-full bg-navy hover:bg-navy-2 disabled:opacity-50 text-white font-black py-3 rounded-2xl transition-all text-sm"
              >
                {resending ? t("auth.resendingVerification") : t("auth.resendVerification")}
              </button>
            </form>

            <Link
              href="/login"
              className="inline-block text-navy font-black text-sm hover:underline"
            >
              Volver al login
            </Link>
          </>
        )}

      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-navy flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
