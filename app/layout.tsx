import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import Header from "@/components/layout/Header";
import AuthProvider from "@/components/layout/AuthProvider";
import SiteFooter from "@/components/layout/SiteFooter";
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
  title: "ShopHub — Multi-vendor Marketplace",
  description: "Shop the best deals across electronics, fashion, home and groceries.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f1f1f2] text-gray-900">
        <AuthProvider>
          <Header />
          <main className="min-h-[70vh]">{children}</main>
          <SiteFooter />
        </AuthProvider>
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
