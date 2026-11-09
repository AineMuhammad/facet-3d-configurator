import type { Metadata, Viewport } from "next";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Facet — 3D Product Configurator", template: "%s · Facet" },
  description: "Configure products in 3D: materials, colours, parts, AR and shareable links.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f7f7f9" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
