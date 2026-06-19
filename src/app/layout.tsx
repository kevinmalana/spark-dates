import type { Metadata, Viewport } from "next";
import "./globals.css";
import ClientProviders from "./providers";

export const metadata: Metadata = {
  title: "SparkDates — Speed Dating Made Easy",
  description: "Host and join speed dating events. No app download, no sign-up. Just scan, connect, and match.",
  keywords: ["speed dating", "dating events", "singles", "matchmaking", "real-time dating"],
  authors: [{ name: "SparkDates" }],
  openGraph: {
    title: "SparkDates — Speed Dating Made Easy",
    description: "Host and join speed dating events. No app download, no sign-up. Just scan, connect, and match.",
    url: "https://spark-dates.vercel.app",
    siteName: "SparkDates",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "SparkDates — Speed Dating Made Easy",
    description: "Host and join speed dating events. No app download, no sign-up. Just scan, connect, and match.",
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#e11d48",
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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className="bg-white text-gray-900 min-h-screen antialiased">
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}
