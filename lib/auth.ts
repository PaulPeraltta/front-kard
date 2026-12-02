import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";

function getApiUrl(): string | undefined {
  return process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
}

export const authOptions: NextAuthOptions = {
  pages: {
    signIn: "/login",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      authorization: {
        params: {
          scope: "openid email profile https://www.googleapis.com/auth/gmail.readonly",
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email:    { label: "Email",      type: "email"    },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        let res: Response;
        try {
          res = await fetch(`${getApiUrl()}/api/v1/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email:    credentials.email,
              password: credentials.password,
            }),
          });
        } catch {
          return null;
        }

        if (res.status === 403) {
          throw new Error("EMAIL_NOT_VERIFIED");
        }

        if (res.status === 429) {
          const retryAfter = res.headers.get("retry-after");
          const seconds = retryAfter ? parseInt(retryAfter, 10) : NaN;
          if (!Number.isNaN(seconds) && seconds > 0) {
            throw new Error(`RATE_LIMITED:${seconds}`);
          }
          throw new Error("RATE_LIMITED");
        }

        if (!res.ok) return null;

        const data = await res.json();
        // Devolvemos el token del backend junto con los datos del usuario
        return {
          id:           data.user_id,
          email:        data.email,
          name:         data.name,
          backendToken: data.access_token,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      // Login con email/password: user viene del authorize() de arriba
      if (user?.backendToken) {
        token.backendToken = user.backendToken;
        if (user.id) {
          token.backendUserId = user.id;
        }
      }

      // Login con Google
      if (account?.provider === "google") {
        if (account.access_token) {
          token.accessToken  = account.access_token;
          token.refreshToken = account.refresh_token;
          token.tokenExpiry  = account.expires_at;
        }

        // 1. Verificar id_token en el backend y obtener backendToken + user_id canónico
        let backendUserId: string | undefined;
        if (account.id_token) {
          try {
            const res = await fetch(`${getApiUrl()}/api/v1/auth/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id_token: account.id_token }),
            });
            if (res.ok) {
              const data = await res.json();
              token.backendToken = data.access_token;
              if (data.user_id) {
                token.backendUserId = data.user_id;
                backendUserId = data.user_id;
              }
            } else {
              console.warn("[auth/google] Backend rejected Google id_token with status:", res.status);
            }
          } catch (err) {
            console.warn("[auth/google] Failed to authenticate with backend:", err);
          }
        } else {
          console.warn("[auth/google] Google OAuth account did not include id_token.");
        }

        // 2. Guardar tokens de Gmail en el backend DESPUÉS de /auth/google con el user_id del backend
        if (account.refresh_token && account.access_token && backendUserId) {
          const internalSecret = process.env.INTERNAL_API_SECRET;
          if (!internalSecret) {
            console.warn("[gmail/store-token] INTERNAL_API_SECRET is not configured; skipping Gmail token storage.");
          } else {
            await fetch(`${getApiUrl()}/api/v1/gmail/store-token`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Internal-Secret": internalSecret,
              },
              body: JSON.stringify({
                user_id:       backendUserId,
                access_token:  account.access_token,
                refresh_token: account.refresh_token,
                token_expiry:  account.expires_at
                  ? new Date(account.expires_at * 1000).toISOString()
                  : null,
              }),
            }).catch((err) => {
              console.warn("[gmail/store-token] Failed to store Gmail tokens:", err);
            });
          }
        }
      }

      return token;
    },
    async session({ session, token }) {
      const resolvedId = token.backendUserId ?? token.sub;
      if (session?.user && resolvedId) {
        session.user.id = resolvedId;
      }
      // Exponer el token del backend en la sesión para que el frontend lo use
      session.backendToken = token.backendToken ?? null;
      return session;
    },
  },
  debug: process.env.NODE_ENV === "development",
};
