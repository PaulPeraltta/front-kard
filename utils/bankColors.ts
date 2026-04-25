export interface BankTheme {
  gradient: string;   // Tailwind gradient classes for card background
  badge: string;      // Subtle badge background for bank section header
  accent: string;     // Solid accent color for text/borders
  text: string;       // Text color on gradient background
}

const BANK_THEMES: Record<string, BankTheme> = {
  // Argentina
  "Galicia":          { gradient: "from-orange-500 to-amber-400",     badge: "bg-orange-50 border-orange-200 text-orange-700",    accent: "bg-orange-500",  text: "text-white" },
  "BBVA":             { gradient: "from-[#004481] to-[#1464A0]",      badge: "bg-blue-50 border-blue-300 text-blue-900",          accent: "bg-[#004481]",   text: "text-white" },
  "Naranja X":        { gradient: "from-orange-500 to-rose-400",      badge: "bg-orange-50 border-orange-200 text-orange-600",    accent: "bg-orange-500",  text: "text-white" },
  "Santander":        { gradient: "from-red-600 to-red-400",          badge: "bg-red-50 border-red-200 text-red-700",             accent: "bg-red-600",     text: "text-white" },
  "Macro":            { gradient: "from-blue-600 to-cyan-500",        badge: "bg-cyan-50 border-cyan-200 text-cyan-700",          accent: "bg-blue-600",    text: "text-white" },
  "Nación":           { gradient: "from-green-700 to-emerald-500",    badge: "bg-green-50 border-green-200 text-green-700",       accent: "bg-green-700",   text: "text-white" },
  "BNA":              { gradient: "from-green-700 to-emerald-500",    badge: "bg-green-50 border-green-200 text-green-700",       accent: "bg-green-700",   text: "text-white" },
  "Supervielle":      { gradient: "from-red-600 to-rose-400",          badge: "bg-red-50 border-red-200 text-red-700",             accent: "bg-red-600",     text: "text-white" },
  "Patagonia":        { gradient: "from-teal-600 to-cyan-400",        badge: "bg-teal-50 border-teal-200 text-teal-700",          accent: "bg-teal-600",    text: "text-white" },
  "Credicoop":        { gradient: "from-sky-700 to-sky-500",          badge: "bg-sky-50 border-sky-200 text-sky-700",             accent: "bg-sky-700",     text: "text-white" },
  "Hipotecario":      { gradient: "from-indigo-600 to-indigo-400",    badge: "bg-indigo-50 border-indigo-200 text-indigo-700",    accent: "bg-indigo-600",  text: "text-white" },
  "Banco Provincia":  { gradient: "from-blue-800 to-blue-600",        badge: "bg-blue-50 border-blue-200 text-blue-800",          accent: "bg-blue-800",    text: "text-white" },
  "Banco Ciudad":     { gradient: "from-yellow-500 to-amber-400",     badge: "bg-yellow-50 border-yellow-200 text-yellow-700",    accent: "bg-yellow-500",  text: "text-white" },
  "Naranja":          { gradient: "from-orange-500 to-rose-400",      badge: "bg-orange-50 border-orange-200 text-orange-600",    accent: "bg-orange-500",  text: "text-white" },
  "Mercado Pago":     { gradient: "from-sky-500 to-cyan-400",         badge: "bg-sky-50 border-sky-200 text-sky-700",             accent: "bg-sky-500",     text: "text-white" },
  "Brubank":          { gradient: "from-violet-500 to-fuchsia-400",   badge: "bg-violet-50 border-violet-200 text-violet-700",    accent: "bg-violet-500",  text: "text-white" },
  "Ualá":             { gradient: "from-fuchsia-600 to-pink-400",     badge: "bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700", accent: "bg-fuchsia-600", text: "text-white" },

  // USA
  "Chase":            { gradient: "from-blue-800 to-blue-600",        badge: "bg-blue-50 border-blue-200 text-blue-800",          accent: "bg-blue-800",    text: "text-white" },
  "Bank of America":  { gradient: "from-red-700 to-red-500",          badge: "bg-red-50 border-red-200 text-red-700",             accent: "bg-red-700",     text: "text-white" },
  "Citi":             { gradient: "from-blue-600 to-sky-400",         badge: "bg-sky-50 border-sky-200 text-sky-700",             accent: "bg-blue-600",    text: "text-white" },
  "Capital One":      { gradient: "from-red-600 to-orange-400",       badge: "bg-red-50 border-red-200 text-red-600",             accent: "bg-red-600",     text: "text-white" },

  // Brazil
  "Nubank":           { gradient: "from-purple-700 to-violet-500",    badge: "bg-purple-50 border-purple-200 text-purple-700",    accent: "bg-purple-700",  text: "text-white" },
  "Nu Pagamentos S.A.": { gradient: "from-purple-700 to-violet-500",  badge: "bg-purple-50 border-purple-200 text-purple-700",    accent: "bg-purple-700",  text: "text-white" },
  "Itaú":             { gradient: "from-orange-600 to-amber-400",     badge: "bg-orange-50 border-orange-200 text-orange-700",    accent: "bg-orange-600",  text: "text-white" },
  "Bradesco":         { gradient: "from-red-600 to-rose-400",         badge: "bg-red-50 border-red-200 text-red-600",             accent: "bg-red-600",     text: "text-white" },

  // Colombia
  "Bancolombia":      { gradient: "from-yellow-500 to-amber-300",     badge: "bg-yellow-50 border-yellow-200 text-yellow-800",    accent: "bg-yellow-500",  text: "text-slate-900" },

  // Global
  "HSBC":             { gradient: "from-red-600 to-red-400",          badge: "bg-red-50 border-red-200 text-red-700",             accent: "bg-red-600",     text: "text-white" },
  "American Express": { gradient: "from-sky-600 to-cyan-400",         badge: "bg-sky-50 border-sky-200 text-sky-700",             accent: "bg-sky-600",     text: "text-white" },
  "Revolut":          { gradient: "from-slate-800 to-slate-600",      badge: "bg-slate-50 border-slate-200 text-slate-700",       accent: "bg-slate-800",   text: "text-white" },
};

const DEFAULT_THEME: BankTheme = {
  gradient: "from-slate-700 to-slate-500",
  badge: "bg-slate-50 border-slate-200 text-slate-700",
  accent: "bg-slate-700",
  text: "text-white",
};

export function getBankTheme(bankName: string): BankTheme {
  if (BANK_THEMES[bankName]) return BANK_THEMES[bankName];
  const lower = bankName.toLowerCase();
  for (const [key, theme] of Object.entries(BANK_THEMES)) {
    if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return theme;
    }
  }
  return DEFAULT_THEME;
}
