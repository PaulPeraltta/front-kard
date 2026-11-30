import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getServerSession } from "next-auth";
import { authOptions } from "./api/auth/[...nextauth]/route";
import AuthProvider from "../components/AuthProvider";
import { ConfirmProvider } from "../context/ConfirmContext";
import { LanguageProvider } from "../context/LanguageContext";
import { PlanProvider } from "../context/PlanContext";
import { ProUpgradeProvider } from "../context/ProUpgradeContext";
import ConditionalFooter from "../components/ConditionalFooter";
import ServiceWorkerRegistrar from "../components/ServiceWorkerRegistrar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kard",
  description: "Organizá todos tus resúmenes en un solo lugar.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kard",
  },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png",   sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#090957",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable}`} style={{ overscrollBehavior: "none" }}>
      <body className="font-sans antialiased flex flex-col min-h-screen" style={{ overscrollBehavior: "none" }}>
        <AuthProvider session={session}>
          <LanguageProvider>
            <PlanProvider>
              <ProUpgradeProvider>
                <ConfirmProvider>
                  {children}
                  <ConditionalFooter />
                  {/* Bottom breathing room on mobile */}
                  <div className="block sm:hidden h-[42px]" />
                </ConfirmProvider>
              </ProUpgradeProvider>
            </PlanProvider>
          </LanguageProvider>
        </AuthProvider>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
