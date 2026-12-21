import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";
import { PwaManager } from "@/components/PwaManager";

export const metadata: Metadata = {
  title: "Helpdesk MPPC — Mesa de Ayuda OTIC",
  description:
    "Sistema de Gestión de Tickets y Soporte Técnico del Ministerio del Poder Popular para la Cultura de Venezuela",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Helpdesk MPPC",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0F2C59",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900">
        <ToastProvider>
          <PwaManager />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
