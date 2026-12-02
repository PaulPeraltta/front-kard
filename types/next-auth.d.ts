// types/next-auth.d.ts
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  /**
   * Extiende la interfaz 'Session' para incluir el 'id' del usuario y el token del backend.
   * Esto nos permite acceder a 'session.user.id' y 'session.backendToken' en nuestro frontend.
   */
  interface Session {
    user: {
      /** El ID único del usuario en el backend (UUID o ID migrado) */
      id: string;
    } & DefaultSession["user"];
    backendToken?: string | null;
  }

  interface User {
    backendToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    backendToken?: string;
    backendUserId?: string;
    accessToken?: string;
    refreshToken?: string;
    tokenExpiry?: number;
  }
}
