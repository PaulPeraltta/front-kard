// components/SearchBar.tsx
import React from "react";
import { useT } from "@/context/LanguageContext";

interface SearchBarProps {
  userId: string;
  setUserId: (id: string) => void;
  loading: boolean;
  uploading: boolean;
  onSearch: () => void;
}

export default function SearchBar({ userId, setUserId, loading, uploading, onSearch }: SearchBarProps) {
  const t = useT();
  return (
    <div className="flex flex-1 bg-white p-2 rounded-2xl shadow-sm border border-slate-200">
      <label htmlFor="search-user-id" className="sr-only">{t("accessibility.userId")}</label>
      <input
        id="search-user-id"
        type="text"
        placeholder="Pegá tu User ID..."
        className="flex-1 px-4 py-2 bg-transparent outline-none text-sm"
        value={userId}
        onChange={(e) => setUserId(e.target.value)}
      />
      <button
        onClick={onSearch}
        disabled={loading || uploading}
        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl font-medium transition-all disabled:bg-slate-300 text-sm"
      >
        {loading ? "Buscando..." : "Cargar"}
      </button>
    </div>
  );
}
