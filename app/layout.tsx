import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Size Chart Maker",
  description:
    "Bikin size chart bergambar untuk celana, baju, dan jaket lalu unduh sebagai PNG.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-stone-50 text-stone-900">
        {children}
      </body>
    </html>
  );
}
