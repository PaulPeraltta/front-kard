"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";

export default function GmailCallbackPage() {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const called = useRef(false);
  const [message, setMessage] = useState("Conectando Gmail…");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    if (called.current) return;

    const code    = searchParams.get("code");
    const userId  = searchParams.get("state");
    const errParam = searchParams.get("error");

    if (errParam) {
      setError("El acceso fue denegado.");
      setTimeout(() => router.push("/profile"), 3000);
      return;
    }

    if (!code || !userId) {
      setError("Parámetros inválidos.");
      setTimeout(() => router.push("/profile"), 3000);
      return;
    }

    called.current = true;

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/callback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, user_id: userId }),
    })
      .then(r => {
        if (!r.ok) throw new Error("Error al conectar Gmail.");
        return r.json();
      })
      .then(() => {
        setMessage("¡Gmail conectado!");
        setTimeout(() => router.push("/profile"), 1500);
      })
      .catch(e => {
        setError(e.message);
        setTimeout(() => router.push("/profile"), 3000);
      });
  }, [status, searchParams, router]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-10 max-w-sm w-full text-center space-y-4">
        {error ? (
          <>
            <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center mx-auto">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </div>
            <p className="font-black text-slate-800">{error}</p>
            <p className="text-xs text-slate-400">Redirigiendo al perfil…</p>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-2xl bg-[#090957]/10 flex items-center justify-center mx-auto">
              <div className="w-6 h-6 border-2 border-[#090957] border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="font-black text-slate-800">{message}</p>
            <p className="text-xs text-slate-400">Un momento…</p>
          </>
        )}
      </div>
    </div>
  );
}
