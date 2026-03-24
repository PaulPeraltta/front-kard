// components/UploadButton.tsx
import React from "react";

interface UploadButtonProps {
  uploading: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export default function UploadButton({ uploading, onUpload }: UploadButtonProps) {
  return (
    <label className={`flex items-center justify-center px-6 py-3 rounded-2xl font-medium cursor-pointer transition-all shadow-sm text-sm border-2 
      ${uploading ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed" : "bg-white border-blue-600 text-blue-600 hover:bg-blue-50"}`}>
      <span className="flex items-center gap-2">
        {uploading ? "🤖 IA Procesando..." : "📄 + Subir PDF"}
      </span>
      <input 
        type="file" 
        accept="application/pdf" 
        className="hidden" 
        onChange={onUpload} 
        disabled={uploading}
      />
    </label>
  );
}