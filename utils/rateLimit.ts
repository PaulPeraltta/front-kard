export function parseRetryAfterMinutes(retryAfterHeader: string | null): number | null {
  if (!retryAfterHeader) return null;
  const trimmed = retryAfterHeader.trim();
  if (!trimmed) return null;

  const seconds = parseInt(trimmed, 10);
  if (!Number.isNaN(seconds) && seconds > 0) {
    return Math.max(1, Math.ceil(seconds / 60));
  }

  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    const diffSec = Math.ceil((dateMs - Date.now()) / 1000);
    if (diffSec > 0) {
      return Math.max(1, Math.ceil(diffSec / 60));
    }
  }

  return null;
}

export function formatRateLimitMessage(
  retryAfter: number | string | null | undefined,
  t: (key: string, vars?: Record<string, string | number>) => string
): string {
  let minutes: number | null = null;

  if (typeof retryAfter === "number") {
    if (retryAfter > 0) {
      minutes = Math.max(1, Math.ceil(retryAfter / 60));
    }
  } else if (typeof retryAfter === "string") {
    minutes = parseRetryAfterMinutes(retryAfter);
  }

  if (minutes === null) {
    return t("rateLimit.fewMinutes");
  }
  if (minutes === 1) {
    return t("rateLimit.oneMinute");
  }
  return t("rateLimit.manyMinutes", { n: minutes });
}
