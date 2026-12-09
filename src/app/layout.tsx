import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Crystal People (Lite) — Monthly Performance Check-Ins",
  description:
    "Internal monthly performance check-in workspace for Crystal Group (20-person team), powered by Next.js, Supabase, and Google Gemini.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
