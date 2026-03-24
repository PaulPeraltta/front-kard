// components/StatementCard.tsx
import React from "react";

// --- FUNCIONES DE UTILIDAD ---
const formatearPlata = (monto: string) => {
  const numero = parseFloat(monto);
  if (isNaN(numero)) return "$" + monto;
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  }).format(numero);
};

const obtenerMensajeCierre = (fechaCierre: string | undefined) => {
  if (!fechaCierre) return null;
  const cierre = new Date(fechaCierre + "T00:00:00");
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  cierre.setHours(0, 0, 0, 0);
  const diferenciaTiempo = cierre.getTime() - hoy.getTime();
  const diasFaltantes = Math.ceil(diferenciaTiempo / (1000 * 3600 * 24));

  if (diasFaltantes === 1) return { texto: "⏳ ¡Cierra mañana! Pateá tus gastos.", color: "bg-orange-100 text-orange-700 border-orange-200" };
  if (diasFaltantes === 0) return { texto: "⚠️ ¡Cierra HOY! No uses esta tarjeta.", color: "bg-red-100 text-red-700 border-red-200" };
  if (diasFaltantes > 1 && diasFaltantes <= 5) return { texto: `🔔 Cierra en ${diasFaltantes} días`, color: "bg-blue-50 text-blue-600 border-blue-100" };
  
  return null;
};

// --- DEFINICIÓN DE PROPS (TypeScript) ---
interface StatementCardProps {
  tarjeta: any; 
  onDelete: (id: string) => void;
}

export default function StatementCard({ tarjeta, onDelete }: StatementCardProps) {
  const alertaCierre = obtenerMensajeCierre(tarjeta.closing_date);

  return (
    <div className="bg-white rounded-3xl p-6 shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col justify-between h-64 relative overflow-hidden group hover:shadow-2xl transition-all">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-bl-full -z-10 group-hover:scale-110 transition-transform duration-500"></div>
      
      <button 
        onClick={() => onDelete(tarjeta.id)}
        className="absolute top-4 right-4 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all text-xs font-bold z-10"
        title="Eliminar tarjeta"
      >
        ✕
      </button>

      <div className="flex justify-between items-start pr-8">
        <div>
          <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-1">
            {tarjeta.card_franchise}
          </p>
          <h2 className="text-2xl font-bold text-slate-800">
            {tarjeta.bank_name}
          </h2>
        </div>
        <div className="bg-slate-100 px-3 py-1 rounded-lg">
          <p className="text-sm font-mono text-slate-600 font-medium">
            •••• {tarjeta.last_four_digits}
          </p>
        </div>
      </div>

      {alertaCierre && (
        <div className={`mt-2 inline-block px-3 py-1 rounded-md border text-xs font-semibold ${alertaCierre.color}`}>
          {alertaCierre.texto}
        </div>
      )}

      <div className="mt-auto">
        <div className="flex justify-between items-end mb-1">
          <p className="text-sm text-slate-500 font-medium">Vence el {tarjeta.due_date}</p>
          {tarjeta.closing_date && (
            <p className="text-xs text-slate-400">Cierre: {tarjeta.closing_date}</p>
          )}
        </div>
        <p className="text-4xl font-black text-slate-900 tracking-tight">
          {formatearPlata(tarjeta.amount_due)}
        </p>
      </div>
    </div>
  );
}