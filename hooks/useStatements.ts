// hooks/useStatements.ts
import { useState } from "react";
import { useConfirm } from "@/context/ConfirmContext";

export const useStatements = () => {
  const confirm = useConfirm();
  const [userId, setUserId] = useState("");
  const [userEmail, setUserEmail] = useState(""); // <-- El estado para el email
  const [tarjetas, setTarjetas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const buscarTarjetas = async () => {
    if (!userId) {
      setError("Por favor, ingresá un ID de usuario válido.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `http://localhost:8000/api/v1/statements/user/${userId}`
      );
      if (!response.ok) throw new Error("No se pudo conectar con el servidor.");
      const data = await response.json();
      setTarjetas(data);
    } catch (err) {
      setError(
        "Error de conexión. ¿Está prendido el backend en el puerto 8000?"
      );
    } finally {
      setLoading(false);
    }
  };

  const subirPDF = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!userId) {
      setError("Tenés que estar logueado para subir un resumen.");
      e.target.value = "";
      return;
    }
    setUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("user_id", userId);
    // Le pasamos el email (o un fallback por si justo falla algo en la sesión)
    formData.append("user_email", userEmail || "sin-email@kard.com"); 

    try {
      const response = await fetch(
        "http://localhost:8000/api/v1/statements/upload",
        {
          method: "POST",
          body: formData,
        }
      );
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Error al procesar el PDF.");
      }
      await buscarTarjetas(); // Recargamos la lista
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const eliminarTarjeta = async (statementId: string) => {
    const ok = await confirm({
      title: "Eliminar tarjeta",
      message: "Esta acción es permanente. Se eliminará el resumen y no podrás recuperarlo.",
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    try {
      const response = await fetch(
        `http://localhost:8000/api/v1/statements/${statementId}`,
        {
          method: "DELETE",
        }
      );
      if (!response.ok) throw new Error("No se pudo eliminar la tarjeta.");
      setTarjetas((actuales) => actuales.filter((t) => t.id !== statementId));
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Devolvemos todo lo que la vista va a necesitar (¡Ahora sí con el email!)
  return {
    userId,
    setUserId,
    userEmail,
    setUserEmail,
    tarjetas,
    loading,
    uploading,
    error,
    buscarTarjetas,
    subirPDF,
    eliminarTarjeta,
  };
};