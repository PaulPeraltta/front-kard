"use client";

import { getSession } from "next-auth/react";

/**
 * Wrapper sobre fetch que agrega automáticamente el token JWT del backend.
 * Usar en lugar de fetch() directo para cualquier llamada a la API de Kard.
 *
 * Uso: const res = await apiFetch(`${API}/api/v1/statements/user/${id}`)
 */
export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const session = await getSession();
  const token = (session as any)?.backendToken as string | undefined;

  const headers = new Headers(options.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // No forzar Content-Type en FormData — el browser lo pone con el boundary correcto
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(url, { ...options, headers });
}
