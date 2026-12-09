import type { Metadata, Viewport } from 'next';
import { Syne, Outfit, DM_Sans, Barlow_Condensed, Arimo, Instrument_Serif, Space_Mono } from 'next/font/google';
import './globals.css';
import Providers from '../components/shared/Providers';
import Navbar from '../components/shared/Navbar';
import Footer from '../components/shared/Footer';
import MobileBottomNav from '../components/shared/MobileBottomNav';
import PwaInstallBanner from '../components/shared/PwaInstallBanner';

// Load Syne for high-fidelity headlines
const syneFont = Syne({
  subsets: ['latin'],
  weight: ['700', '800'],
  display: 'swap',
  variable: '--font-syne'
});

// Load Outfit for highly-legible body copies
const outfitFont = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-outfit'
});

// Self-host DM Sans & Barlow Condensed via next/font so slow networks never block on Google Fonts CSS
const dmSansFont = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-dm-sans'
});

const barlowCondensedFont = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  display: 'swap',
  variable: '--font-barlow-condensed'
});

// New Vybetix editorial brand fonts (Arimo + Instrument Serif italic + Space Mono)
const arimoFont = Arimo({
  subsets: ['latin'],
  weight: ['400', '700'],
  display: 'swap',
  variable: '--font-arimo'
});

const instrumentSerifFont = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['italic'],
  display: 'swap',
  variable: '--font-instrument-serif'
});

const spaceMonoFont = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  display: 'swap',
  variable: '--font-space-mono'
});

export const metadata: Metadata = {
  metadataBase: new URL('https://vybetix.com'),
  title: {
    default: 'Vybetix | The Smartest Event Ticketing Platform in Nigeria',
    template: '%s | Vybetix'
  },
  description: 'Buy and sell tickets for live concerts, campus shows, tech events, and festivals in Nigeria. The most secure ticketing platform with fraud-proof HMAC-sealed tickets.',
  keywords: ['ticketing platform', 'event tickets Nigeria', 'buy event tickets', 'sell event tickets', 'concert tickets', 'campus shows', 'fraud-proof tickets', 'online ticketing', 'event management', 'Vybetix'],
  authors: [{ name: 'Vybetix' }],
  creator: 'Vybetix',
  publisher: 'Vybetix',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: 'Vybetix | The Smartest Event Ticketing Platform in Nigeria',
    description: 'Buy and sell tickets for live concerts, campus shows, tech events, and festivals in Nigeria. The most secure ticketing platform with fraud-proof HMAC-sealed tickets.',
    url: 'https://vybetix.com',
    siteName: 'Vybetix',
    locale: 'en_NG',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vybetix | The Smartest Event Ticketing Platform in Nigeria',
    description: 'Buy and sell tickets for live concerts, campus shows, tech events, and festivals in Nigeria.',
    creator: '@vybetix',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicons/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicons/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicons/favicon.ico', sizes: 'any' },
    ],
    apple: [
      { url: '/favicons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/favicons/site.webmanifest',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body
        className={`${syneFont.variable} ${outfitFont.variable} ${dmSansFont.variable} ${barlowCondensedFont.variable} ${arimoFont.variable} ${instrumentSerifFont.variable} ${spaceMonoFont.variable} font-outfit antialiased bg-[#0D0D0D] text-zinc-100 min-h-screen flex flex-col`}
        suppressHydrationWarning={true}
      >
        <Providers>
          <Navbar />
          <main className="flex-1 flex flex-col w-full max-w-full overflow-x-clip">
            {children}
          </main>
          <Footer />
          <PwaInstallBanner />
          <MobileBottomNav />
        </Providers>
      </body>
    </html>
  );
}

