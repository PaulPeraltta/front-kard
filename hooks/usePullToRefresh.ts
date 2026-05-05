import { useState, useEffect, useRef } from "react";

const THRESHOLD = 64; // px to pull before triggering
const MAX_PULL   = 82; // max visual stretch (px)

export function usePullToRefresh(onRefresh: () => Promise<void>) {
  const [pullY, setPullY]         = useState(0);
  const [refreshing, setRefresh]  = useState(false);

  const startY    = useRef(0);
  const latestPullY = useRef(0);
  const active    = useRef(false);

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      // Only activate when scroll is at the very top
      if (window.scrollY > 4) return;
      startY.current = e.touches[0].clientY;
      active.current = true;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!active.current) return;
      const delta = e.touches[0].clientY - startY.current;
      if (delta <= 0) {
        // Scrolling up — cancel
        active.current = false;
        latestPullY.current = 0;
        setPullY(0);
        return;
      }
      // Rubber-band: diminishing resistance past threshold
      const clamped = Math.min(delta * 0.45, MAX_PULL);
      latestPullY.current = clamped;
      setPullY(clamped);
    };

    const onTouchEnd = async () => {
      if (!active.current) return;
      active.current = false;
      const py = latestPullY.current;
      latestPullY.current = 0;

      if (py >= THRESHOLD) {
        setRefresh(true);
        setPullY(THRESHOLD); // hold indicator while refreshing
        try {
          await onRefresh();
        } finally {
          setRefresh(false);
          setPullY(0);
        }
      } else {
        setPullY(0);
      }
    };

    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchmove",  onTouchMove,  { passive: true });
    document.addEventListener("touchend",   onTouchEnd);

    return () => {
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchmove",  onTouchMove);
      document.removeEventListener("touchend",   onTouchEnd);
    };
  }, [onRefresh]);

  return {
    pullY,
    refreshing,
    triggered: pullY >= THRESHOLD,
  };
}
