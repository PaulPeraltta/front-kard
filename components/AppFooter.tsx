import Link from "next/link";

export default function AppFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="hidden sm:block mt-auto bg-[#090957]">
      <div className="max-w-6xl mx-auto px-6 md:px-12 py-8 space-y-5">

        {/* Brand + tagline */}
        <div>
          <p className="font-black text-white text-base tracking-tight">Kard</p>
          <p className="text-xs text-white/50 mt-0.5 leading-relaxed">
            Gestioná tus resúmenes de tarjeta de crédito de forma simple e inteligente.
          </p>
        </div>

        {/* Links */}
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          {[
            { label: "Política de privacidad", href: "/privacy"  },
            { label: "Feedback / Contacto",    href: "/feedback" },
          ].map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              className="text-[11px] font-bold text-white/60 hover:text-white transition-colors"
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Copyright */}
        <p className="text-[10px] text-white/30 font-bold">
          © {year} Kard. Todos los derechos reservados.
        </p>

      </div>
    </footer>
  );
}
