import type { Metadata, Viewport } from "next";
import { Analytics } from "@/components/Analytics";
import { Footer } from "@/components/Footer";
import { text } from "@/text/en";
import "./globals.css";

export const metadata: Metadata = {
  title: text.app.name,
  description: text.app.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Footer />
        <Analytics websiteId={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID} />
      </body>
    </html>
  );
}
