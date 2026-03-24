// app/page.tsx
"use client";

import { useSession } from "next-auth/react";
import { useEffect } from "react";
import StatementCard from "../components/StatementCard";
import UploadButton from "../components/UploadButton";
import AuthButton from "../components/AuthButton";
import { useStatements } from "../hooks/useStatements";

export default function Home() {
  const { data: session } = useSession();
  const {
    userId,
    setUserId,
    userEmail,     // <-- Agregamos el email
    setUserEmail,  // <-- Agregamos el actualizador del email
    tarjetas,
    loading,
    uploading,
    error,
    buscarTarjetas,
    subirPDF,
    eliminarTarjeta,
  } = useStatements();

  // Extraemos el texto puro del ID y el Email para que React no se maree
  const googleId = session?.user?.id;
  const googleEmail = session?.user?.email;

  // 1. Sincronizamos el ID y el Email de Google con nuestro hook
  useEffect(() => {
    if (googleId && googleId !== userId) {
      setUserId(googleId);
    }
    if (googleEmail && googleEmail !== userEmail) {
      setUserEmail(googleEmail);
    }
  }, [googleId, googleEmail, userId, userEmail, setUserId, setUserEmail]);

  // 2. Buscamos las tarjetas SOLO cuando el userId ya tiene tu número de Google
  useEffect(() => {
    if (userId) {
      buscarTarjetas();
    }
  // Ignoramos el warning de React para evitar que la función vuelva a disparar el bucle
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const totalGeneral = tarjetas.reduce(
    (acc, t) => acc + (parseFloat(t.amount_due) || 0),
    0,
  );
  const totalFormateado = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(totalGeneral);

  // Nuestro espía para confirmar que todo viaja bien
  console.log("Renderizando Dashboard. ID:", userId, "Email:", userEmail);

  return (
    <main className="flex min-h-screen flex-col items-center p-12 bg-slate-50 text-slate-900 font-sans">
      <div className="flex w-full max-w-6xl justify-between items-center mb-10">
        <div>
          <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 mb-2">
            Kard <span className="text-blue-600">Dashboard</span>
          </h1>
          <p className="text-lg text-slate-500">Tu motor financiero con IA.</p>
        </div>
        {/* NUESTRO NUEVO COMPONENTE */}
        <AuthButton />
      </div>

      {session ? (
        <>
          <div className="flex w-full max-w-2xl justify-center mb-12">
            <UploadButton uploading={uploading} onUpload={subirPDF} />
          </div>

          {error && (
            <div className="mb-8 p-4 w-full max-w-2xl bg-red-50 text-red-600 rounded-xl border border-red-100 text-center">
              {error}
            </div>
          )}

          {tarjetas.length > 0 && (
            <div className="w-full max-w-6xl mb-8 bg-gradient-to-r from-blue-700 to-indigo-800 rounded-3xl p-8 text-white shadow-xl flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold mb-1">Total a pagar</h2>
                <p className="text-sm text-blue-200">
                  Sumatoria de tus tarjetas
                </p>
              </div>
              <div className="bg-white/10 px-6 py-3 rounded-2xl backdrop-blur-sm border border-white/20">
                <span className="text-5xl font-black">{totalFormateado}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl">
            {tarjetas.map((t) => (
              <StatementCard
                key={t.id}
                tarjeta={t}
                onDelete={eliminarTarjeta}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center mt-20 p-12 bg-white rounded-3xl border-2 border-dashed border-slate-200">
          <p className="text-slate-400 mb-6 font-medium text-lg">
            Iniciá sesión para empezar a gestionar tus tarjetas.
          </p>
          <AuthButton />
        </div>
      )}
    </main>
  );
}