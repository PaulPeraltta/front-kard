"use client";
import { useState } from "react";
import { getBankTheme } from "@/utils/bankColors";

const BANK_DOMAINS: Record<string, string> = {
  // Argentina
  "galicia":         "bancogalicia.com.ar",
  "bbva":            "bbva.com.ar",
  "santander":       "santander.com.ar",
  "macro":           "macro.com.ar",
  "naranja x":       "naranjax.com",
  "naranja":         "naranjax.com",
  "hsbc":            "hsbc.com.ar",
  "icbc":            "icbc.com.ar",
  "ciudad":          "bancociudad.com.ar",
  "nacion":          "bna.com.ar",
  "banco nacion":    "bna.com.ar",
  "patagonia":       "bancopatagonia.com.ar",
  "supervielle":     "supervielle.com.ar",
  "brubank":         "brubank.com.ar",
  "uala":            "uala.com.ar",
  "mercadopago":     "mercadopago.com.ar",
  "cabal":           "cabal.coop.ar",
  // International
  "chase":           "chase.com",
  "bank of america": "bankofamerica.com",
  "wells fargo":     "wellsfargo.com",
  "citi":            "citi.com",
  "citibank":        "citibank.com",
  "capital one":     "capitalone.com",
  "amex":            "americanexpress.com",
  "american express":"americanexpress.com",
  "barclays":        "barclays.co.uk",
  "hsbc uk":         "hsbc.co.uk",
  "bancolombia":     "bancolombia.com",
  "davivienda":      "davivienda.com",
  "nubank":          "nubank.com.br",
  "itau":            "itau.com.br",
  "bradesco":        "bradesco.com.br",
  "santander br":    "santanderbrasil.com.br",
  "bbva mx":         "bbva.mx",
  "bbva mexico":     "bbva.mx",
  "banamex":         "banamex.com",
  "banorte":         "banorte.com",
};

function getDomain(bankName: string): string | null {
  const lower = bankName.toLowerCase();
  for (const [key, domain] of Object.entries(BANK_DOMAINS)) {
    if (lower.includes(key)) return domain;
  }
  return null;
}

interface BankLogoProps {
  bankName: string;
  size?: number;
  className?: string;
}

export default function BankLogo({ bankName, size = 40, className = "" }: BankLogoProps) {
  const [failed, setFailed] = useState(false);
  const theme = getBankTheme(bankName);
  const domain = getDomain(bankName);

  if (domain && !failed) {
    // Proxy route handles Clearbit → Google favicon fallback server-side
    const src = `/api/bank-logo?domain=${domain}`;
    return (
      <div
        className={`rounded-xl bg-white flex items-center justify-center overflow-hidden shadow-sm ${className}`}
        style={{ width: size, height: size, flexShrink: 0 }}
      >
        <img
          src={src}
          alt={bankName}
          width={size - 8}
          height={size - 8}
          loading="lazy"
          decoding="async"
          className="object-contain"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  // Final fallback: gradient badge with initial
  return (
    <div
      className={`rounded-xl bg-gradient-to-br ${theme.gradient} flex items-center justify-center shadow-sm ${className}`}
      style={{ width: size, height: size, flexShrink: 0 }}
    >
      <span className="text-white font-black text-base leading-none">
        {bankName.charAt(0).toUpperCase()}
      </span>
    </div>
  );
}
