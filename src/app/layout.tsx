import type { Metadata } from "next";
import { getSiteUrl, isSeoApproved } from "@/lib/biolane-seo"; // BIOLANE_SEO_V10

import "./globals.css";
export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: { default: "Biolane Tunisie | Catalogue professionnel", template: "%s | Biolane Tunisie" },
  description: "Découvrez les univers Biolane Tunisie et contactez notre équipe pour devenir partenaire professionnel.",
  applicationName: "Biolane Tunisie",
  robots: isSeoApproved()
    ? { index: true, follow: true }
    : { index: false, follow: false, googleBot: { index: false, follow: false } },
  openGraph: {
    type: "website",
    locale: "fr_TN",
    siteName: "Biolane Tunisie",
    title: "Biolane Tunisie | Catalogue professionnel",
    description: "Découvrez les univers Biolane Tunisie et contactez notre équipe commerciale.",
    url: "/",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}