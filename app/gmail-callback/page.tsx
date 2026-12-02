"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { apiFetch } from "@/utils/apiFetch";
import { useT } from "@/context/LanguageContext";

function GmailCallbackContent() {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useT();
  const called = useRef(false);
  const [connected, setConnected] = useState(false);
  const [asyncError, setAsyncError] = useState<string | null>(null);

  const code     = searchParams.get("code");
  const state    = searchParams.get("state");
  const errParam = searchParams.get("error");
  const userId   = session?.user?.id;

  const validationError =
    status === "loading"
      ? null
      : errParam
        ? t("gmailCallback.denied")
        : !userId
          ? t("gmailCallback.sessionRequired")
          : !code || !state
            ? t("gmailCallback.invalidParams")
            : null;

  const error = validationError ?? asyncError;

  useEffect(() => {
    if (status === "loading") return;

    if (validationError) {
      const target = !errParam && !userId ? "/login" : "/profile";
      const timer = setTimeout(() => router.push(target), 3000);
      return () => clearTimeout(timer);
    }

    if (called.current || !code || !state || !userId) return;
    called.current = true;

    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/callback`, {
      method: "POST",
      body: JSON.stringify({ code, state, user_id: userId }),
    })
      .then(r => {
        if (r.status === 400) {
          throw new Error(t("gmailCallback.expiredOrInvalid"));
        }
        if (!r.ok) {
          throw new Error(t("gmailCallback.error"));
        }
        return r.json();
      })
      .then(() => {
        setConnected(true);
        setTimeout(() => router.push("/profile"), 1500);
      })
      .catch(e => {
        setAsyncError(e instanceof Error ? e.message : t("gmailCallback.error"));
        setTimeout(() => router.push("/profile"), 3000);
      });
  }, [status, validationError, errParam, userId, code, state, router, t]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-10 max-w-sm w-full text-center space-y-4">
        {error ? (
          <>
            <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center mx-auto">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </div>
            <p className="font-black text-slate-800">{error}</p>
            <p className="text-xs text-text-secondary">{t("gmailCallback.redirecting")}</p>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-2xl bg-navy/10 flex items-center justify-center mx-auto">
              <div className="w-6 h-6 border-2 border-navy border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="font-black text-slate-800">
              {connected ? t("gmailCallback.connected") : t("gmailCallback.connecting")}
            </p>
            <p className="text-xs text-text-secondary">{t("gmailCallback.waitMoment")}</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function GmailCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-navy border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <GmailCallbackContent />
    </Suspense>
  );
}
