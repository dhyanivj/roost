import type { Metadata } from "next";
import "./globals.css";
import "./home-redesign.css";

export const metadata: Metadata = {
  title: "ROOST - Hotel Luxury by House of Owlet — Pure White Hotel Linen & Wholesale Bedding",
  description:
    "Direct mill-to-hotel pure white 100% cotton hotel bedsheets, pillow covers, comforters, duvet covers & pillows. Instant wholesale calculator, bulk discounts, PDF quotations & WhatsApp support.",
  keywords: [
    "Roost hotel linen",
    "pure white hotel bedsheet",
    "100% cotton hotel bedding",
    "hospitality linen wholesale India",
    "400 TC satin stripe bedsheet",
    "House of Owlet",
  ],
  authors: [{ name: "Roost — Hotel Luxury by House of Owlet" }],
  robots: "index, follow",
  alternates: {
    canonical: "https://dhyanivj.github.io/roost/",
  },
  icons: {
    icon: "/assets/logo.png",
    apple: "/assets/logo.png",
  },
  openGraph: {
    type: "website",
    siteName: "ROOST — Hotel Luxury by House of Owlet",
    title: "ROOST — Pure White 100% Cotton Hotel Linen & Wholesale Catalog",
    description:
      "Configure pure white 100% cotton hotel bedsheets, pillow covers, duvets & pillows. MOV ₹50,000, up to 5% bulk discount, 15% sampling tier with free shipping, PDF quotation & WhatsApp inquiry.",
    url: "https://dhyanivj.github.io/roost/",
    locale: "en_IN",
    images: [
      {
        url: "https://dhyanivj.github.io/roost/assets/banner-linen.jpg",
        width: 1344,
        height: 756,
        alt: "Roost pure white 100% cotton luxury hotel bedding",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ROOST — Pure White 100% Cotton Hotel Linen & Wholesale Catalog",
    description:
      "Direct mill-to-hotel pure white 100% cotton hospitality linen. Live wholesale pricing, 5% GST breakdown, downloadable PDF quotations & WhatsApp inquiry.",
    images: ["https://dhyanivj.github.io/roost/assets/banner-linen.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#fff5ee" />
        <meta name="color-scheme" content="light" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+Bengali:wght@400;500;600&family=Noto+Sans+Devanagari:wght@400;500;600&family=Noto+Sans+Gujarati:wght@400;500;600&family=Noto+Sans+Kannada:wght@400;500;600&family=Noto+Sans+Tamil:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
