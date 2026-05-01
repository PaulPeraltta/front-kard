const SPANISH_PREPOSITIONS = /\b(de|del|a|en|y|el|la|los|las)\b/gi;

function fixPrepositions(s: string): string {
  return s.replace(SPANISH_PREPOSITIONS, (m) => m.toLowerCase());
}

export function fmtDate(
  d: string,
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
  locale = "es-AR",
): string {
  return fixPrepositions(
    new Date(d + "T00:00:00").toLocaleDateString(locale, opts),
  );
}

export function fmtDateShort(d: string, locale = "es-AR"): string {
  return fixPrepositions(
    new Date(d + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "short" }),
  );
}

export function fmtDateObj(
  date: Date,
  opts: Intl.DateTimeFormatOptions,
  locale = "es-AR",
): string {
  return fixPrepositions(date.toLocaleDateString(locale, opts));
}
