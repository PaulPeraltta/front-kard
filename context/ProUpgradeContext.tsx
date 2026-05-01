"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import ProUpgradeModal from "@/components/ProUpgradeModal";

interface ProUpgradeContextValue {
  showUpgrade: (featureKey?: string) => void;
}

const ProUpgradeContext = createContext<ProUpgradeContextValue>({
  showUpgrade: () => {},
});

export function ProUpgradeProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [featureKey, setFeatureKey] = useState<string | undefined>(undefined);

  const showUpgrade = useCallback((key?: string) => {
    setFeatureKey(key);
    setOpen(true);
  }, []);

  return (
    <ProUpgradeContext.Provider value={{ showUpgrade }}>
      {children}
      {open && (
        <ProUpgradeModal
          featureKey={featureKey}
          onClose={() => setOpen(false)}
        />
      )}
    </ProUpgradeContext.Provider>
  );
}

export function useProUpgrade() {
  return useContext(ProUpgradeContext).showUpgrade;
}
