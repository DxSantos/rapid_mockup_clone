import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { StoreHydrator } from "@/components/StoreHydrator";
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
  title: {
    default: "DL Mockups — Mockups 2D e 3D",
    template: "%s — DL Mockups",
  },
  description: "Crie apresentações comerciais de produtos com artes personalizadas, visualização 3D e exportação em alta resolução.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <StoreHydrator />
        <div className="flex min-h-screen overflow-x-hidden bg-slate-50">
          <Sidebar />
          <div className="flex min-h-screen min-w-0 flex-1 flex-col overflow-x-hidden">
            <TopBar />
            <main className="min-w-0 flex-1">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
