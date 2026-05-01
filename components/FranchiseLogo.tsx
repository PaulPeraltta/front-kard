interface FranchiseLogoProps {
  franchise: string;
  className?: string;
  light?: boolean; // white version for dark card backgrounds
}

export default function FranchiseLogo({ franchise, className = "", light = false }: FranchiseLogoProps) {
  const f = franchise.toLowerCase();

  if (f.includes("visa")) {
    return (
      <svg viewBox="0 0 60 20" className={className} aria-label="Visa">
        <text
          x="0" y="17"
          fontFamily="Arial Black, sans-serif"
          fontWeight="900"
          fontSize="18"
          fill={light ? "white" : "#1A1F71"}
          letterSpacing="1"
        >
          VISA
        </text>
      </svg>
    );
  }

  if (f.includes("mastercard")) {
    return (
      <svg viewBox="0 0 38 24" className={className} aria-label="Mastercard">
        <circle cx="13" cy="12" r="11" fill="#EB001B" />
        <circle cx="25" cy="12" r="11" fill="#F79E1B" />
        <path d="M19 4.8a11 11 0 0 1 0 14.4A11 11 0 0 1 19 4.8z" fill="#FF5F00" />
      </svg>
    );
  }

  if (f.includes("amex") || f.includes("american express")) {
    return (
      <svg viewBox="0 0 60 20" className={className} aria-label="Amex">
        {!light && <rect x="0" y="0" width="60" height="20" rx="3" fill="#007BC1" />}
        <text x={light ? "0" : "5"} y="15" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="10" fill="white" letterSpacing="0.5">AMEX</text>
      </svg>
    );
  }

  if (f.includes("discover")) {
    return (
      <svg viewBox="0 0 70 24" className={className} aria-label="Discover">
        {!light && <rect x="0" y="0" width="70" height="24" rx="4" fill="#F76F20" />}
        <text x="6" y="17" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="11" fill={light ? "white" : "white"}>DISCOVER</text>
      </svg>
    );
  }

  if (f.includes("naranja")) {
    return (
      <svg viewBox="0 0 80 24" className={className} aria-label="Naranja X">
        {!light && <rect x="0" y="0" width="80" height="24" rx="4" fill="#FF6B00" />}
        <text x="6" y="17" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="11" fill="white">NARANJA X</text>
      </svg>
    );
  }

  if (f.includes("cabal")) {
    return (
      <svg viewBox="0 0 55 24" className={className} aria-label="Cabal">
        {!light && <rect x="0" y="0" width="55" height="24" rx="4" fill="#003087" />}
        <text x="6" y="17" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="12" fill="white">CABAL</text>
      </svg>
    );
  }

  if (f.includes("union") || f.includes("unionpay")) {
    return (
      <svg viewBox="0 0 75 24" className={className} aria-label="UnionPay">
        {!light && <rect x="0" y="0" width="75" height="24" rx="4" fill="#CC0000" />}
        <text x="6" y="17" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="11" fill="white">UNIONPAY</text>
      </svg>
    );
  }

  if (f.includes("diners")) {
    return (
      <svg viewBox="0 0 65 24" className={className} aria-label="Diners Club">
        {!light && <rect x="0" y="0" width="65" height="24" rx="4" fill="#2C2C2C" />}
        <text x="6" y="17" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="10" fill="white">DINERS CLUB</text>
      </svg>
    );
  }

  return (
    <span className={`text-xs font-bold uppercase tracking-wide ${light ? "text-white/80" : "opacity-80"} ${className}`}>
      {franchise}
    </span>
  );
}
