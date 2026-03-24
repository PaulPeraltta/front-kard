// components/AuthButton.tsx
"use client";

import { signIn, signOut, useSession } from "next-auth/react";

export default function AuthButton() {
  const { data: session } = useSession();

  if (session) {
    return (
      <div className="flex items-center gap-4 bg-white p-2 pr-4 rounded-2xl shadow-sm border border-slate-200">
{session.user?.image && (
          <img 
            src={session.user.image} 
            alt="User" 
            className="w-10 h-10 rounded-xl object-cover"
            referrerPolicy="no-referrer" 
          />
        )}
        <div className="flex flex-col">
          <span className="text-sm font-bold text-slate-800 leading-none">
            {session.user?.name}
          </span>
          <button 
            onClick={() => signOut()}
            className="text-xs text-red-500 font-medium hover:underline text-left"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => signIn("google")}
      className="flex items-center gap-3 bg-white border-2 border-slate-200 px-6 py-3 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
    >
      <img src="https://authjs.dev/img/providers/google.svg" alt="Google" className="w-5 h-5" />
      Iniciar sesión con Google
    </button>
  );
}