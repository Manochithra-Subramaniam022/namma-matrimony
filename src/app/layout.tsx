import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap-grid.min.css";
import "./globals.css";
import { LanguageProvider } from "@/frontend/context/LanguageContext";
import { BRANDING } from "@/constants/branding";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nammamatrimony.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: `${BRANDING.brandNameTamil} | ${BRANDING.brandName} - ${BRANDING.taglineTamil}`,
  description: `${BRANDING.brandName} - ${BRANDING.subTaglineTamil}. 100% சரிபார்க்கப்பட்ட வரன்கள் மற்றும் இலவச மேட்ரிமோனி சேவை.`,
  keywords: ["Namma Matrimony", "Tamil Matrimony", "நம்ம மேட்ரிமோனி", "தமிழ் மேட்ரிமோனி", "Jathagam Matching", "Tamil Bride Groom"],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: `${BRANDING.brandNameTamil} | ${BRANDING.brandName}`,
    description: `${BRANDING.taglineTamil} - ${BRANDING.subTaglineTamil}`,
    type: "website",
    images: [
      {
        url: "/icon.png",
        width: 512,
        height: 512,
        alt: BRANDING.brandName,
      },
    ],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: BRANDING.brandName,
  alternateName: BRANDING.brandNameTamil,
  url: siteUrl,
  logo: `${siteUrl}/icon.png`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ta"
      className="h-full w-full max-w-full overflow-x-hidden antialiased"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+Tamil:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body
        className="min-h-full w-full max-w-full flex flex-col font-sans bg-background text-foreground selection:bg-primary/20 selection:text-primary overflow-x-hidden"
        suppressHydrationWarning
      >
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
