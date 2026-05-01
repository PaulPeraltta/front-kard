"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useSession } from "next-auth/react";
import { apiFetch } from "@/utils/apiFetch";

export type EffectivePlan = "TRIAL" | "FREE" | "PREMIUM";

interface PlanState {
  effectivePlan: EffectivePlan;
  planType: string;
  trialDaysLeft: number | null;
  isLoading: boolean;
}

interface PlanContextValue extends PlanState {
  isPro: boolean;
  isFree: boolean;
  // DEV ONLY — remove before production
  _devOverride: EffectivePlan | null;
  _setDevOverride: (p: EffectivePlan | null) => void;
}

const PlanContext = createContext<PlanContextValue>({
  effectivePlan: "TRIAL",
  planType: "TRIAL",
  trialDaysLeft: null,
  isPro: true,
  isFree: false,
  isLoading: true,
  _devOverride: null,
  _setDevOverride: () => {},
});

export function PlanProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [state, setState] = useState<PlanState>({
    effectivePlan: "TRIAL",
    planType: "TRIAL",
    trialDaysLeft: null,
    isLoading: true,
  });
  const [devOverride, setDevOverride] = useState<EffectivePlan | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) {
      setState(prev => ({ ...prev, isLoading: false }));
      return;
    }
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/${userId}/profile`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => {
        setState({
          effectivePlan: (data.effective_plan ?? "TRIAL") as EffectivePlan,
          planType: data.plan_type ?? "TRIAL",
          trialDaysLeft: data.trial_days_left ?? null,
          isLoading: false,
        });
      })
      .catch(() => setState(prev => ({ ...prev, isLoading: false })));
  }, [session, status]);

  const active = devOverride ?? state.effectivePlan;
  const isPro = active === "TRIAL" || active === "PREMIUM";
  const isFree = active === "FREE";

  return (
    <PlanContext.Provider value={{
      ...state,
      effectivePlan: active,
      isPro,
      isFree,
      _devOverride: devOverride,
      _setDevOverride: setDevOverride,
    }}>
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan() {
  return useContext(PlanContext);
}
