import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";

const API = process.env.NEXT_PUBLIC_API_URL;

export const authOptions = {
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
        try {
          const res = await fetch(`${API}/api/v1/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email:    credentials.email,
              password: credentials.password,
            }),
          });
          if (!res.ok) return null;
          const data = await res.json();
          // Devolvemos el token del backend junto con los datos del usuario
          return {
            id:           data.user_id,
            email:        data.email,
            name:         data.name,
            backendToken: data.access_token,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    // @ts-ignore
    async jwt({ token, user, account }) {
      // Login con email/password: user viene del authorize() de arriba
      if (user?.backendToken) {
        token.backendToken = user.backendToken;
      }

      // Login con Google
      if (account?.provider === "google" && account.access_token) {
        token.accessToken  = account.access_token;
        token.refreshToken = account.refresh_token;
        token.tokenExpiry  = account.expires_at;

        // Guardar tokens de Gmail en el backend
        if (account.refresh_token) {
          await fetch(`${API}/api/v1/gmail/store-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              user_id:       token.sub,
              access_token:  account.access_token,
              refresh_token: account.refresh_token,
              token_expiry:  account.expires_at
                ? new Date(account.expires_at * 1000).toISOString()
                : null,
            }),
          }).catch(() => {});
        }

        // Obtener token del backend para este usuario de Google
        try {
          const res = await fetch(`${API}/api/v1/auth/google`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              google_id: token.sub,
              email:     token.email,
              name:      token.name,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            token.backendToken = data.access_token;
          }
        } catch {}
      }

      return token;
    },
    // @ts-ignore
    async session({ session, token }) {
      if (session?.user && token.sub) {
        // @ts-ignore
        session.user.id = token.sub;
      }
      // Exponer el token del backend en la sesión para que el frontend lo use
      // @ts-ignore
      session.backendToken = token.backendToken ?? null;
      return session;
    },
  },
  debug: process.env.NODE_ENV === "development",
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
