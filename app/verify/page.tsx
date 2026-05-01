"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

type Status = "verifying" | "success" | "error";

export default function VerifyPage() {
  const searchParams = useSearchParams();
  const token        = searchParams.get("token");
  const [status, setStatus] = useState<Status>("verifying");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) { setStatus("error"); setMessage("Token no encontrado."); return; }
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/verify/${token}`)
      .then(async res => {
        const data = await res.json();
        if (res.ok) { setStatus("success"); }
        else        { setStatus("error"); setMessage(data.detail || "Token inválido."); }
      })
      .catch(() => { setStatus("error"); setMessage("Error de conexión."); });
  }, [token]);

  return (
    <div className="min-h-screen bg-[#090957] flex items-center justify-center px-6">
      <div className="bg-white rounded-3xl p-10 shadow-2xl shadow-black/30 max-w-sm w-full text-center">

        {status === "verifying" && (
          <>
            <div className="w-12 h-12 rounded-full border-4 border-slate-100 border-t-[#090957] animate-spin mx-auto mb-5" />
            <p className="text-[#090957] font-black text-lg">Verificando tu email...</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h2 className="text-[#090957] font-black text-xl mb-2">¡Email verificado!</h2>
            <p className="text-slate-500 text-sm mb-8">Tu cuenta está activa. Ya podés iniciar sesión en Kard.</p>
            <Link
              href="/login"
              className="inline-block bg-[#090957] hover:bg-[#0c0c7a] text-white font-black px-8 py-3.5 rounded-2xl transition-all shadow-lg shadow-[#090957]/30"
            >
              Iniciar sesión →
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </div>
            <h2 className="text-[#090957] font-black text-xl mb-2">No pudimos verificar</h2>
            <p className="text-slate-500 text-sm mb-8">{message}</p>
            <Link
              href="/login"
              className="inline-block bg-[#090957] hover:bg-[#0c0c7a] text-white font-black px-8 py-3.5 rounded-2xl transition-all"
            >
              Volver al login
            </Link>
          </>
        )}

      </div>
    </div>
  );
}
