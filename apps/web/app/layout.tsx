import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/lib/app-context";
import { ConfirmProvider } from "@/components/confirm-provider";
import { PlusOneProvider } from "@/components/plus-one-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pianist Are Here",
  description: "피아노 학원 소개 · 상담 신청 · 수강 관리",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#5b21b6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-zinc-50 text-zinc-900">
        <AppProvider>
          <ConfirmProvider>
            <PlusOneProvider>
              {children}
              <Toaster />
            </PlusOneProvider>
          </ConfirmProvider>
        </AppProvider>
      </body>
    </html>
  );
}
