"use client";
import { useState, useRef, useCallback, useEffect, useId } from "react";
import { useT } from "@/context/LanguageContext";
import { usePlan } from "@/context/PlanContext";
import { useProUpgrade } from "@/context/ProUpgradeContext";
import { fmtDate } from "@/utils/formatDate";
import { apiFetch } from "@/utils/apiFetch";
import { useDialog } from "@/hooks/useDialog";

type Step = "idle" | "uploading" | "preview" | "saving" | "gmail-syncing" | "gmail-done" | "gmail-passwords";

interface Balance { amount: string; currency: string; }
interface Consumption { date: string; description: string; amount: number; currency: string; category: string | null; installment: string | null; }

interface Preview {
  bank_name: string;
  card_franchise: string;
  last_four_digits: string;
  due_date: string;
  closing_date: string;
  balances: Balance[];
  minimum_payment: string;
  interest_rate_tna: string;
  consumptions: Consumption[];
}

interface UploadModalProps {
  userId: string;
  userEmail: string;
  onSuccess: () => void;
  onClose: () => void;
}

const API     = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/statements`;
const API_BASE = process.env.NEXT_PUBLIC_API_URL;

const formatPreviewMoney = (amount: string, currency: string) => {
  const n = parseFloat(amount);
  if (isNaN(n)) return `${currency} ${amount}`;
  return `${currency} ${new Intl.NumberFormat(undefined, {
    style: "currency", currency, currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
  }).format(n)}`;
};

const formatPreviewDate = (d: string) => {
  if (!d) return "—";
  return fmtDate(d, { day: "2-digit", month: "long", year: "numeric" });
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-0.5">{label}</p>
      <p className="text-slate-800 font-bold text-sm">{value || "—"}</p>
    </div>
  );
}

export default function UploadModal({ userId, userEmail, onSuccess, onClose }: UploadModalProps) {
  const t = useT();
  const { isFree } = usePlan();
  const showUpgrade = useProUpgrade();
  const [step, setStep]         = useState<Step>("idle");
  const [dragging, setDragging] = useState(false);
  const [error, setError]       = useState("");
  const [preview, setPreview]   = useState<Preview | null>(null);
  const [alias, setAlias]       = useState("");
  const fileInputRef            = useRef<HTMLInputElement>(null);

  const [gmailConnected, setGmailConnected]   = useState(false);
  const [gmailResult, setGmailResult]         = useState<{ processed: number; skipped: number; encrypted: number; manualRequired: number } | null>(null);
  const [needsPassword, setNeedsPassword]     = useState<{ filename: string; sender: string; subject: string }[]>([]);
  const [pdfPasswords, setPdfPasswords]       = useState<Record<string, string>>({});
  const [manualRequired, setManualRequired]   = useState<{ sender: string; subject: string }[]>([]);
  const titleId = useId();
  const dialogRef = useDialog<HTMLDivElement>(onClose);

  useEffect(() => {
    if (!userId) return;
    apiFetch(`${API_BASE}/api/v1/gmail/status`)
      .then(r => r.json())
      .then(d => setGmailConnected(d.connected))
      .catch(() => {});
  }, [userId]);

  const handleGmailSync = useCallback(async () => {
    setStep("gmail-syncing");
    setError("");
    try {
      const res = await apiFetch(`${API_BASE}/api/v1/gmail/sync`, { method: "POST" });
      if (!res.ok) throw new Error("Error al sincronizar.");
      const data = await res.json();
      setGmailResult({ processed: data.processed, skipped: data.skipped, encrypted: data.encrypted ?? 0, manualRequired: data.manual_required?.length ?? 0 });
      setManualRequired(data.manual_required ?? []);
      if (data.needs_password?.length > 0) {
        setNeedsPassword(data.needs_password);
        setStep("gmail-passwords");
      } else {
        setStep("gmail-done");
      }
      if (data.processed > 0) onSuccess();
    } catch (e: any) {
      setError(e.message);
      setStep("idle");
    }
  }, [userId, onSuccess]);

  const handleFile = useCallback(async (file: File) => {
    const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
    if (file.type !== "application/pdf") {
      setError(t("upload.pdfOnly"));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(t("upload.fileTooLarge"));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setError("");
    setStep("uploading");
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await apiFetch(`${API}/parse`, { method: "POST", body: form });
      if (!res.ok) {
        if (res.status === 415) throw new Error(t("upload.invalidPdf"));
        if (res.status === 413) throw new Error(t("upload.fileTooLarge"));
        if (res.status === 429) throw new Error(t("upload.dailyQuotaExceeded"));
        const d = await res.json().catch(() => null);
        throw new Error(d?.detail || t("upload.pdfError"));
      }
      const data = await res.json();
      setPreview({
        bank_name:         data.bank_name        ?? "",
        card_franchise:    data.card_franchise    ?? "",
        last_four_digits:  data.last_four_digits  ?? "----",
        due_date:          data.due_date          ?? "",
        closing_date:      data.closing_date      ?? "",
        balances:          (data.balances ?? []).map((b: any) => ({ amount: String(b.amount), currency: b.currency })),
        minimum_payment:   String(data.financial_data?.minimum_payment ?? ""),
        interest_rate_tna: String(data.financial_data?.interest_rate_tna ?? ""),
        consumptions:      (data.consumptions ?? []).map((c: any) => ({
          date:        c.date,
          description: c.description,
          amount:      typeof c.amount === "string" ? parseFloat(c.amount) : c.amount,
          currency:    c.currency,
          category:    c.category ?? null,
          installment: c.installment ?? null,
        })),
      });
      setAlias("");
      setStep("preview");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t("upload.pdfError"));
      setStep("idle");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [t]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleConfirm = async () => {
    if (!preview) return;
    setStep("saving");
    setError("");
    try {
      const res = await apiFetch(`${API}/save`, {
        method: "POST",
        body: JSON.stringify({
          user_id:          userId,
          user_email:       userEmail,
          bank_name:        preview.bank_name,
          card_franchise:   preview.card_franchise,
          last_four_digits: preview.last_four_digits,
          due_date:         preview.due_date,
          closing_date:     preview.closing_date || null,
          payment_alias:    alias.trim() || null,
          balances:         preview.balances.map(b => ({ amount: parseFloat(b.amount) || 0, currency: b.currency })),
          minimum_payment:   parseFloat(preview.minimum_payment) || null,
          interest_rate_tna: parseFloat(preview.interest_rate_tna) || null,
          consumptions:      preview.consumptions,
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.detail || "No se pudo guardar."); }
      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e.message);
      setStep("preview");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/50 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
      >

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-7 pt-7 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-navy/8 flex items-center justify-center flex-shrink-0">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-navy" strokeWidth="2" strokeLinecap="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
            </div>
            <div>
              <h2 id={titleId} className="text-navy font-black text-lg leading-none">{t("upload.title")}</h2>
              <p className="text-text-secondary text-xs mt-0.5">
                {step === "idle"          && t("upload.subtitleIdle")}
                {step === "uploading"     && t("upload.subtitleUploading")}
                {step === "preview"       && "Revisá los datos y confirmá."}
                {step === "saving"        && "Guardando tarjeta..."}
                {step === "gmail-syncing"    && "Escaneando tu bandeja de entrada..."}
                {step === "gmail-passwords" && t("upload.subtitleGmailPasswords")}
                {step === "gmail-done"      && t("upload.subtitleGmailDone")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("accessibility.closeDialog")}
            className="w-8 h-8 flex items-center justify-center rounded-full text-text-secondary hover:bg-slate-100 transition-all"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>

        {/* ── Divider ── */}
        <div className="h-px bg-slate-100 mx-7" />

        {/* ── Body ── */}
        <div className="px-7 py-6">

          {/* IDLE */}
          {step === "idle" && (
            <div className="space-y-4">
              {error && <p className="text-red-500 text-sm font-semibold bg-red-50 rounded-2xl px-4 py-3">{error}</p>}

              {/* Gmail sync option */}
              <button
                onClick={() => {
                  if (isFree) { showUpgrade("plans.proF2"); return; }
                  if (gmailConnected) handleGmailSync();
                }}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-2 transition-all text-left
                  ${isFree
                    ? "border-slate-100 bg-slate-50 hover:bg-slate-100/80 hover:border-slate-200"
                    : gmailConnected
                      ? "border-navy/20 bg-navy/3 hover:bg-navy/6 hover:border-navy/40"
                      : "border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed"}`}
              >
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center flex-shrink-0 shadow-sm border border-slate-100 relative">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke={!isFree && gmailConnected ? "var(--color-navy)" : "#94a3b8"} strokeWidth="1.5" strokeLinejoin="round"/>
                    <polyline points="22,6 12,13 2,6" stroke={!isFree && gmailConnected ? "var(--color-navy)" : "#94a3b8"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  {isFree && (
                    <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center">
                      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
                        <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                      </svg>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className={`font-black text-sm ${!isFree && gmailConnected ? "text-navy" : "text-slate-500"}`}>
                      {t("upload.syncGmail")}
                    </p>
                    {isFree && (
                      <span className="text-[11px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-600">Pro</span>
                    )}
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {isFree
                      ? t("paywall.proOnly")
                      : gmailConnected
                        ? "Buscá resúmenes bancarios en tu bandeja automáticamente"
                        : "Conectá tu Gmail desde el perfil para usar esta función"}
                  </p>
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isFree ? "#f59e0b" : "var(--color-navy)"} strokeWidth="2.5" strokeLinecap="round" className="flex-shrink-0">
                  <path d="m9 18 6-6-6-6"/>
                </svg>
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-100" />
                <span className="text-xs font-black uppercase tracking-widest text-text-secondary">{t("upload.orUploadPdf")}</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>

              <button
                type="button"
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragEnter={() => setDragging(true)}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-all
                  ${dragging ? "border-navy bg-navy/5 scale-[1.01]" : "border-slate-200 hover:border-navy/40 hover:bg-slate-50"}`}
              >
                <div className="w-12 h-12 rounded-2xl bg-navy/8 flex items-center justify-center">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-navy" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="12" y1="18" x2="12" y2="12"/>
                    <polyline points="9 15 12 12 15 15"/>
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-slate-700 font-bold text-sm">{t("upload.dropPdf")}</p>
                  <p className="text-text-secondary text-xs mt-0.5">o hacé click para seleccionar · máx. 5 MB</p>
                </div>
              </button>
              <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden"
                aria-label={t("accessibility.selectPdf")}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            </div>
          )}

          {/* UPLOADING */}
          {step === "uploading" && (
            <div className="flex flex-col items-center justify-center py-12 gap-5">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 rounded-full border-4 border-slate-100" />
                <div className="absolute inset-0 rounded-full border-4 border-navy border-t-transparent animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-navy" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="9" y1="13" x2="15" y2="13"/>
                    <line x1="9" y1="17" x2="15" y2="17"/>
                  </svg>
                </div>
              </div>
              <div className="text-center">
                <p className="text-navy font-black text-base">{t("upload.processing")}</p>
                <p className="text-text-secondary text-xs mt-1">{t("upload.extracting")}</p>
              </div>
            </div>
          )}

          {/* PREVIEW */}
          {step === "preview" && preview && (
            <div className="space-y-5">
              {error && <p className="text-red-500 text-sm font-semibold bg-red-50 rounded-2xl px-4 py-3">{error}</p>}

              {/* Read-only summary card */}
              <div className="bg-slate-50 rounded-2xl p-5 space-y-4">
                <p className="text-xs font-black uppercase tracking-widest text-text-secondary">Datos extraídos</p>

                <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                  <Row label="Banco"          value={preview.bank_name} />
                  <Row label="Franquicia"     value={preview.card_franchise} />
                  <Row label="Últimos 4 dígitos" value={preview.last_four_digits === "----" ? "No disponible" : `•••• ${preview.last_four_digits}`} />
                  <Row label="Vencimiento"    value={formatPreviewDate(preview.due_date)} />
                  {preview.closing_date && (
                    <Row label="Fecha de cierre" value={formatPreviewDate(preview.closing_date)} />
                  )}
                  {preview.minimum_payment && parseFloat(preview.minimum_payment) > 0 && (
                    <Row label="Pago mínimo"  value={formatPreviewMoney(preview.minimum_payment, preview.balances[0]?.currency ?? "ARS")} />
                  )}
                  {preview.interest_rate_tna && parseFloat(preview.interest_rate_tna) > 0 && (
                    <Row label="TNA"          value={`${preview.interest_rate_tna}%`} />
                  )}
                </div>

                {/* Balances */}
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-text-secondary mb-2">Saldos</p>
                  <div className="space-y-1.5">
                    {preview.balances.map((b, i) => (
                      <div key={i} className="flex items-center justify-between bg-white rounded-xl px-4 py-2.5 border border-slate-100">
                        <span className="text-xs font-black uppercase tracking-widest text-text-secondary">{b.currency}</span>
                        <span className="text-slate-800 font-black text-sm">{formatPreviewMoney(b.amount, b.currency)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Alias input */}
              <div>
                <label htmlFor="statement-alias" className="block text-xs font-black uppercase tracking-widest text-text-secondary mb-2">
                  Alias de tarjeta <span className="text-text-secondary normal-case tracking-normal font-medium">(opcional)</span>
                </label>
                <input
                  id="statement-alias"
                  type="text"
                  value={alias}
                  onChange={e => setAlias(e.target.value)}
                  placeholder="Ej: Mi Visa personal, Tarjeta del trabajo..."
                  maxLength={40}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-slate-800 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy transition-all"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => { setStep("idle"); setPreview(null); setError(""); }}
                  className="flex-1 border-2 border-slate-200 hover:bg-slate-50 text-slate-600 font-bold py-3 rounded-2xl transition-all text-sm"
                >
                  {t("upload.cancel")}
                </button>
                <button
                  onClick={handleConfirm}
                  className="flex-1 bg-navy hover:bg-navy-2 text-white font-black py-3 rounded-2xl transition-all text-sm shadow-lg shadow-navy/25 active:scale-[0.98]"
                >
                  Confirmar y añadir
                </button>
              </div>
            </div>
          )}

          {/* SAVING */}
          {step === "saving" && (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="w-12 h-12 rounded-full border-4 border-slate-100 border-t-navy animate-spin" />
              <p className="text-navy font-black text-sm">Guardando tarjeta...</p>
            </div>
          )}

          {/* GMAIL SYNCING */}
          {step === "gmail-syncing" && (
            <div className="flex flex-col items-center justify-center py-12 gap-5">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 rounded-full border-4 border-slate-100" />
                <div className="absolute inset-0 rounded-full border-4 border-navy border-t-transparent animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-navy" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                </div>
              </div>
              <div className="text-center">
                <p className="text-navy font-black text-base">Escaneando Gmail...</p>
                <p className="text-text-secondary text-xs mt-1">Buscando resúmenes bancarios en tu bandeja</p>
              </div>
            </div>
          )}

          {/* GMAIL PASSWORDS */}
          {step === "gmail-passwords" && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 bg-amber-50 rounded-2xl px-4 py-3">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" className="mt-0.5 flex-shrink-0">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                <p className="text-xs text-amber-700 font-bold">
                  {needsPassword.length === 1 ? "1 PDF está protegido" : `${needsPassword.length} PDFs están protegidos`} con contraseña. Ingresá la clave de cada uno o saltealos.
                </p>
              </div>

              {needsPassword.map((pdf, index) => (
                <div key={pdf.filename} className="rounded-2xl border border-slate-100 p-4 space-y-2">
                  <p className="text-xs font-black text-slate-700 truncate">{pdf.subject}</p>
                  <p className="text-xs text-text-secondary truncate">{pdf.sender}</p>
                  <label htmlFor={`pdf-password-${index}`} className="sr-only">{t("accessibility.passwordForPdf", { subject: pdf.subject })}</label>
                  <input
                    id={`pdf-password-${index}`}
                    type="password"
                    placeholder="Contraseña del PDF"
                    value={pdfPasswords[pdf.filename] ?? ""}
                    onChange={e => setPdfPasswords(p => ({ ...p, [pdf.filename]: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy transition-all"
                  />
                </div>
              ))}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setStep("gmail-done")}
                  className="flex-1 border-2 border-slate-200 text-slate-500 font-bold py-2.5 rounded-2xl text-sm hover:bg-slate-50 transition-all"
                >
                  Saltar
                </button>
                <button
                  onClick={async () => {
                    setStep("gmail-syncing");
                    try {
                      const res = await apiFetch(`${API_BASE}/api/v1/gmail/sync-with-passwords`, {
                        method: "POST",
                        body: JSON.stringify({ passwords: pdfPasswords }),
                      });
                      const data = await res.json();
                      setGmailResult(prev => ({
                        processed:      (prev?.processed      ?? 0) + (data.processed ?? 0),
                        skipped:        (prev?.skipped        ?? 0) + (data.skipped   ?? 0),
                        encrypted:      data.encrypted ?? 0,
                        manualRequired: (prev?.manualRequired ?? 0) + (data.manual_required?.length ?? 0),
                      }));
                      if (data.processed > 0) onSuccess();
                      setManualRequired(prev => [...prev, ...(data.manual_required ?? [])]);
                      if (data.needs_password?.length > 0) {
                        setNeedsPassword(data.needs_password);
                        setStep("gmail-passwords");
                      } else {
                        setStep("gmail-done");
                      }
                    } catch {
                      setStep("gmail-done");
                    }
                  }}
                  className="flex-1 bg-navy text-white font-black py-2.5 rounded-2xl text-sm hover:bg-navy-2 transition-all"
                >
                  Reintentar
                </button>
              </div>
            </div>
          )}

          {/* GMAIL DONE */}
          {step === "gmail-done" && gmailResult && (
            <div className="flex flex-col items-center justify-center py-10 gap-5">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${gmailResult.processed > 0 ? "bg-green-100" : "bg-slate-100"}`}>
                {gmailResult.processed > 0 ? (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                ) : (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round">
                    <circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>
                  </svg>
                )}
              </div>
              <div className="text-center space-y-1">
                <p className="font-black text-slate-800 text-base">
                  {gmailResult.processed > 0
                    ? (gmailResult.processed === 1 ? t("upload.syncImportedOne") : t("upload.syncImportedMany", { n: gmailResult.processed }))
                    : t("upload.syncNoNew")}
                </p>
                <p className="text-text-secondary text-xs">
                  {gmailResult.processed > 0
                    ? "Ya podés verlos en tu lista de tarjetas."
                    : "Todos tus resúmenes ya estaban registrados."}
                </p>
                {gmailResult.encrypted > 0 && (
                  <p className="text-amber-500 text-xs font-bold bg-amber-50 rounded-xl px-3 py-2">
                    {gmailResult.encrypted} PDF{gmailResult.encrypted > 1 ? "s tienen" : " tiene"} contraseña. Subílos manualmente desde el PDF que te enviaron por email.
                  </p>
                )}

                {gmailResult.manualRequired > 0 && manualRequired.length === 0 && (
                  <p className="text-amber-600 text-xs font-bold bg-amber-50 rounded-xl px-3 py-2">
                    {gmailResult.manualRequired} email{gmailResult.manualRequired > 1 ? "s requieren" : " requiere"} descarga manual — revisá la pestaña <strong>Pendientes</strong> en Notificaciones.
                  </p>
                )}

                {manualRequired.length > 0 && (
                  <div className="bg-slate-50 rounded-2xl p-3 space-y-2 text-left">
                    <p className="text-xs font-black uppercase tracking-widest text-text-secondary">
                      Requieren descarga manual
                    </p>
                    {manualRequired.map((item, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" className="mt-0.5 flex-shrink-0">
                          <circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>
                        </svg>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-700 truncate">{item.subject}</p>
                          <p className="text-xs text-text-secondary truncate">{item.sender}</p>
                          <p className="text-xs text-amber-600 font-bold mt-0.5">
                            Este banco usa verificación anti-bot. Descargá el PDF desde el email y subílo manualmente.
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={onClose}
                className="w-full bg-navy text-white font-black py-3 rounded-2xl text-sm hover:bg-navy-2 transition-all"
              >
                {t("upload.done")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
