import type { Metadata, Viewport } from "next";
import { Analytics } from "@/components/Analytics";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { text } from "@/text/en";
import "./globals.css";

export const metadata: Metadata = {
  title: text.app.name,
  description: text.app.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf7f2",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper text-ink antialiased">
        <SiteHeader />
        {children}
        <Footer />
        <Analytics websiteId={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID} />
      </body>
    </html>
  );
}
