"use client";

import { useState } from "react";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);
    if (res?.ok) {
      router.push("/");
    } else {
      setError("Email o contraseña incorrectos.");
    }
  };

  const handleGoogle = () => {
    setLoading(true);
    signIn("google", { callbackUrl: "/" });
  };

  return (
    <div className="h-screen overflow-hidden bg-[#090957] flex flex-col">

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm">

          {/* Logo + brand */}
          <div className="flex flex-col items-center mb-6">
            <div className="flex items-center gap-3 mb-1.5">
              <Image
                src="/logo_transparent.png"
                alt="Kard"
                width={80}
                height={80}
                priority
                className="h-20 w-20 object-contain"
              />
              <h1 className="text-white font-black text-5xl tracking-tight leading-none">
                Kard
              </h1>
            </div>
            <p className="text-[#5ce1e6] text-sm font-medium text-center">
              Tu inteligencia financiera, sin fronteras.
            </p>
          </div>

          {/* Card */}
          <div className="bg-white rounded-3xl p-8 shadow-2xl shadow-black/30">

            <h2 className="text-[#090957] font-black text-lg mb-4 text-center">
              Iniciá sesión
            </h2>

            {/* Error */}
            {error && (
              <div className="mb-3 px-4 py-2.5 bg-red-50 border border-red-200 text-red-600 text-sm font-semibold rounded-2xl text-center">
                {error}
              </div>
            )}

            {/* Credentials form */}
            <form onSubmit={handleCredentials} className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="hola@ejemplo.com"
                  required
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-800 text-sm font-medium placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-[#090957]/30 focus:border-[#090957] transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1">
                  Contraseña
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-800 text-sm font-medium placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-[#090957]/30 focus:border-[#090957] transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#090957] hover:bg-[#0c0c7a] disabled:opacity-50 text-white font-black py-3 rounded-2xl transition-all active:scale-[0.98] shadow-lg shadow-[#090957]/30"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Ingresando...
                  </span>
                ) : "Ingresar"}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px bg-slate-100" />
              <span className="text-slate-300 text-xs font-bold uppercase tracking-widest">o</span>
              <div className="flex-1 h-px bg-slate-100" />
            </div>

            {/* Google */}
            <button
              onClick={handleGoogle}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-bold py-2.5 rounded-2xl transition-all active:scale-[0.98] mb-2.5 text-sm"
            >
              <img
                src="https://authjs.dev/img/providers/google.svg"
                alt="Google"
                width={20}
                height={20}
                loading="lazy"
                decoding="async"
                className="w-5 h-5"
              />
              Continuar con Google
            </button>

            {/* Apple — disabled / coming soon */}
            <button
              disabled
              className="w-full flex items-center justify-center gap-3 border-2 border-slate-100 text-slate-300 font-bold py-2.5 rounded-2xl cursor-not-allowed text-sm mb-4"
              title="Próximamente"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
              Continuar con Apple
              <span className="text-[10px] font-black text-slate-300 bg-slate-100 px-2 py-0.5 rounded-full ml-1">
                Próximamente
              </span>
            </button>

            <p className="text-center text-slate-400 text-sm">
              ¿No tenés cuenta?{" "}
              <Link href="/register" className="text-[#090957] font-black hover:underline">
                Registrate gratis
              </Link>
            </p>
          </div>

          <p className="text-white/30 text-xs text-center mt-4">
            © Kard 2026. Todos los derechos reservados.
          </p>
        </div>
      </div>

    </div>
  );
}
