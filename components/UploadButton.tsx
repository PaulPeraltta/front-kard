import React from "react";

interface UploadButtonProps {
  onClick: () => void;
  onSync?: () => void;
  syncing?: boolean;
  syncDisabled?: boolean;
}

export default function UploadButton({ onClick, onSync, syncing, syncDisabled }: UploadButtonProps) {
  return (
    <div className="fixed bottom-8 right-8 z-50 flex items-center gap-2">
      {onSync && (
        <button
          onClick={onSync}
          disabled={syncing || syncDisabled}
          title={syncDisabled ? "Conectá tu Gmail desde el perfil" : "Sincronizar Gmail"}
          className="flex items-center justify-center w-12 h-12 rounded-2xl font-bold cursor-pointer select-none transition-all duration-200 shadow-2xl text-white bg-[#090957] hover:bg-[#0c0c7a] active:scale-95 shadow-[#090957]/40 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg
            width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            className={syncing ? "animate-spin" : ""}
          >
            {syncing ? (
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            ) : (
              <>
                <path d="M3 12a9 9 0 0 1 15-6.7L21 8"/>
                <path d="M21 3v5h-5"/>
                <path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>
                <path d="M3 21v-5h5"/>
              </>
            )}
          </svg>
        </button>
      )}

      <button
        onClick={onClick}
        className="flex items-center gap-3 px-5 py-4 rounded-2xl font-bold cursor-pointer select-none transition-all duration-200 shadow-2xl text-white bg-[#090957] hover:bg-[#0c0c7a] active:scale-95 shadow-[#090957]/40"
        title="Agregar resumen de tarjeta"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="17 8 12 3 7 8"/>
          <line x1="12" y1="3" x2="12" y2="15"/>
        </svg>
        <span className="text-sm">Agregar resumen</span>
      </button>
    </div>
  );
}
