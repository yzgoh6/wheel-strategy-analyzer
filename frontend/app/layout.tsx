import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wheel Strategy Analyzer",
  description: "Options wheel strategy dashboard",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased min-h-screen bg-surface">
        {children}
      </body>
    </html>
  );
}
