import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SparkDates — Speed Dating Made Easy",
  description: "Host and join speed dating events. No app download, no sign-up. Just scan, connect, and match.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-white min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
