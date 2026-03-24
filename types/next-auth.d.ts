// types/next-auth.d.ts
import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  /**
   * Extiende la interfaz 'Session' para incluir el 'id' del usuario.
   * Esto nos permite acceder a 'session.user.id' en nuestro frontend.
   */
  interface Session {
    user: {
      /** El ID único del usuario (de Google o Apple) */
      id: string;
    } & DefaultSession["user"]; // Mantenemos las propiedades por defecto (name, email, image)
  }
}