import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DevGuard AI",
  description: "AI-powered DevOps monitoring platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <div className="min-h-screen bg-[radial-gradient(1200px_circle_at_20%_10%,rgba(63,230,177,0.12),transparent_40%),radial-gradient(900px_circle_at_80%_0%,rgba(76,90,158,0.25),transparent_45%),linear-gradient(180deg,#0d1022,rgba(16,20,42,1))]">
          {children}
        </div>
      </body>
    </html>
  );
}

