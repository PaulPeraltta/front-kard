"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "@/context/LanguageContext";
import { formatRateLimitMessage } from "@/utils/rateLimit";

type Step = "form" | "sent";

export default function RegisterPage() {
  const t = useT();
  const [step, setStep]         = useState<Step>("form");
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) { setError("Las contraseñas no coinciden."); return; }
    if (password.length < 8)  { setError("La contraseña debe tener al menos 8 caracteres."); return; }
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/register`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ name, email, password }),
      });
      if (res.status === 429) {
        throw new Error(formatRateLimitMessage(res.headers.get("retry-after"), t));
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.detail || "Error al registrarse.");
      setStep("sent");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al registrarse.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy flex flex-col">
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">

          {/* Brand */}
          <div className="flex flex-col items-center mb-10">
            <div className="flex items-center gap-4 mb-3">
              <img src="/logo_transparent.png" alt="Kard" className="h-20 w-20 object-contain" />
              <h1 className="text-white font-black text-5xl tracking-tight leading-none">Kard</h1>
            </div>
            <p className="text-cyan text-sm font-medium text-center">
              Tu inteligencia financiera, sin fronteras.
            </p>
          </div>

          {step === "form" ? (
            <div className="bg-white rounded-3xl p-8 shadow-2xl shadow-black/30">
              <h2 className="text-navy font-black text-xl mb-1 text-center">Crear cuenta</h2>
              <p className="text-text-secondary text-xs text-center mb-6">Gratis, sin tarjeta de crédito.</p>

              {error && (
                <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-600 text-sm font-semibold rounded-2xl text-center">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {[
                  { label: "Nombre", type: "text",     value: name,     set: setName,     placeholder: "Juan Pérez" },
                  { label: "Email",  type: "email",    value: email,    set: setEmail,    placeholder: "hola@ejemplo.com" },
                  { label: "Contraseña (mín. 8 caracteres)", type: "password", value: password, set: setPassword, placeholder: "••••••••" },
                  { label: "Confirmar contraseña", type: "password", value: confirm, set: setConfirm, placeholder: "••••••••" },
                ].map(({ label, type, value, set, placeholder }) => (
                  <div key={label}>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">
                      {label}
                    </label>
                    <input
                      type={type}
                      value={value}
                      onChange={e => set(e.target.value)}
                      placeholder={placeholder}
                      required
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy/30 focus:border-navy transition-all"
                    />
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-navy hover:bg-navy-2 disabled:opacity-50 text-white font-black py-3.5 rounded-2xl transition-all active:scale-[0.98] shadow-lg shadow-navy/30 mt-1"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Creando cuenta...
                    </span>
                  ) : "Crear cuenta"}
                </button>
              </form>

              <p className="text-center text-text-secondary text-sm mt-6">
                ¿Ya tenés cuenta?{" "}
                <Link href="/login" className="text-navy font-black hover:underline">
                  Iniciá sesión
                </Link>
              </p>
            </div>
          ) : (
            /* Email sent confirmation */
            <div className="bg-white rounded-3xl p-8 shadow-2xl shadow-black/30 text-center">
              <div className="w-16 h-16 rounded-full bg-navy/8 flex items-center justify-center mx-auto mb-5 text-3xl">
                📧
              </div>
              <h2 className="text-navy font-black text-xl mb-2">Revisá tu email</h2>
              <p className="text-slate-500 text-sm leading-relaxed mb-6">
                Te enviamos un enlace de verificación a <strong className="text-slate-700">{email}</strong>. Hacé click en el enlace para activar tu cuenta.
              </p>
              <p className="text-text-secondary text-xs mb-6">
                ¿No lo ves? Revisá la carpeta de spam.
              </p>
              <Link
                href="/login"
                className="inline-block bg-navy hover:bg-navy-2 text-white font-black px-6 py-3 rounded-2xl transition-all text-sm"
              >
                Ir al login
              </Link>
            </div>
          )}
        </div>
      </div>

      <footer className="py-6 text-center">
        <p className="text-text-secondary-navy text-xs">© Kard 2026. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
