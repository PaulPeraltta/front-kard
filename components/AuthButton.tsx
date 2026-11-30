"use client";

import { signOut, useSession } from "next-auth/react";

export default function AuthButton() {
  const { data: session } = useSession();

  if (session) {
    return (
      <div className="flex items-center gap-3 bg-white/10 border border-white/20 p-1.5 pr-4 rounded-2xl backdrop-blur-sm">
        {session.user?.image && (
          <img
            src={session.user.image}
            alt={session.user.name ?? "User"}
            width={36}
            height={36}
            loading="lazy"
            decoding="async"
            className="w-9 h-9 rounded-xl object-cover flex-shrink-0"
            referrerPolicy="no-referrer"
          />
        )}
        <div className="flex flex-col">
          <span className="text-white text-sm font-bold leading-none">
            {session.user?.name?.split(" ")[0]}
          </span>
          <button
            onClick={() => signOut()}
            className="text-[11px] text-[#5ce1e6] font-semibold hover:underline text-left mt-0.5"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <a
      href="/login"
      className="flex items-center gap-2 bg-white px-5 py-3 rounded-2xl font-bold text-[#090957] hover:bg-slate-100 transition-all shadow-lg text-sm"
    >
      Iniciar sesión
    </a>
  );
}
