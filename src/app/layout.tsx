import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/layout/shell";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
  axes: ["SOFT", "WONK"],
});

function baseUrl(): string {
  const host =
    process.env.VERCEL_URL &&
    `https://${process.env.VERCEL_URL}` ||
    (typeof window !== "undefined" ? window.location.origin : undefined);

  if (host) return host;

  const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
  const port = process.env.NEXT_PUBLIC_APP_PORT ? `:${process.env.NEXT_PUBLIC_APP_PORT}` : "";
  return `${protocol}://${process.env.NEXTAUTH_URL?.replace(/^https?:\/\//, "").split("/")[0] || "localhost"}${port}`;
}

const base = baseUrl();

export const metadata: Metadata = {
  title: "Jay Jalaram — Dish & Bowl Rental Dashboard",
  description:
    "Dish & Bowl Rental Management Dashboard — track dish & bowl rentals, manage returns, monitor balances, and export reports.",
  metadataBase: new URL(base),
  icons: [{ url: "/favicon.svg" }],
  openGraph: {
    title: "Jay Jalaram — Dish & Bowl Rental Dashboard",
    description:
      "Track dish & bowl rentals, manage returns, monitor balances, and export reports.",
    type: "website",
    url: base,
  },
  twitter: {
    card: "summary_large_image",
    title: "Jay Jalaram — Dish & Bowl Rental Dashboard",
    description:
      "Track dish & bowl rentals, manage returns, monitor balances, and export reports.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "@id": `${base}/#organization`,
              "name": "Jay Jalaram Dish & Bowl Rental Dashboard",
              "url": base,
              "description":
                "Dish & Bowl Rental Management Dashboard — track dish & bowl rentals, manage returns, monitor balances, and export reports.",
              "founder": {
                "@type": "Person",
                "name": "Jay Jalaram",
              },
              "sameAs": [],
              "logo": {
                "@type": "ImageObject",
                "url": `${base}/favicon.svg`,
              },
            }),
          }}
        />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-toast focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-foreground focus:shadow-raised"
        >
          Skip to main content
        </a>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
