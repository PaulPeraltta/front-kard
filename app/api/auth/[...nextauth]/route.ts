import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";

const authOptions = {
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
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email:    credentials.email,
              password: credentials.password,
            }),
          });
          if (!res.ok) return null;
          const user = await res.json();
          return user ?? null;
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    // @ts-ignore
    async jwt({ token, account }) {
      if (account?.access_token) {
        token.accessToken  = account.access_token;
        token.refreshToken = account.refresh_token;
        token.tokenExpiry  = account.expires_at;
        // Auto-save Gmail tokens to backend when user signs in with Google
        if (account.refresh_token) {
          await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/gmail/store-token`, {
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
      }
      return token;
    },
    // @ts-ignore
    async session({ session, token }) {
      if (session?.user && token.sub) {
        // @ts-ignore
        session.user.id = token.sub;
      }
      return session;
    },
  },
  debug: process.env.NODE_ENV === "development",
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
