import { SiteIdentityStructuredData } from '../components/StructuredData'
import { SITE_URL } from '@/data/site'
import { homePageCopy, pageMetadata } from '@/lib/pageMetadata'
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { headers } from "next/headers";
import "./globals.css";

const geist = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: '#0c0b0a',
  colorScheme: 'dark',
};

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers()
  const locale = headerList.get('x-locale') === 'ja' ? 'ja' : 'en'
  const { title: name, description } = homePageCopy[locale]
  const home = pageMetadata('home', locale)

  return {
  metadataBase: new URL(SITE_URL),
  title: {
    default: name,
    template: `%s | ${name}`,
  },
  description,
  keywords: [
    "Keigo Minamida",
    "南田桂吾",
    "みなみだけいご",
    "東京大学",
    "University of Tokyo",
    "Ishiguro Laboratory",
    "石黒研究室",
    "Rekimoto Lab",
    "暦本研究室",
    "HCI",
    "Human-Computer Interaction",
    "Augmented Humans",
    "computer vision",
    "machine learning",
    "researcher",
    "entrepreneur",
    "portfolio",
    "SIGGRAPH Asia",
    "Gaussian Splatting",
    "wakabar",
    "UIST",
    "ROTA",
    "4ZIGEN",
    "interactive art",
    "GUGEN2024",
  ],
  authors: [{ name, url: `${SITE_URL}/` }],
  creator: name,
  publisher: name,
  category: "technology",
  openGraph: home.openGraph,
  twitter: {
    ...home.twitter,
    creator: "@keigominamida",
    site: "@keigominamida",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? process.env.GOOGLE_SITE_VERIFICATION,
  },
  alternates: {
    ...home.alternates,
    types: {
      "text/plain": [
        { url: "/llms.txt", title: "LLM site summary" },
        { url: "/llms-full.txt", title: "LLM site summary, full" },
      ],
    },
  },
  icons: {
    icon: [
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      { rel: 'mask-icon', url: '/safari-pinned-tab.svg', color: '#B8A04A' },
    ],
  },
  manifest: '/manifest.json',
  referrer: "strict-origin-when-cross-origin",
  other: {
    "theme-color": "#0C0B0A",
    "color-scheme": "dark",
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
    "apple-mobile-web-app-title": name,
    "application-name": name,
    "msapplication-TileColor": "#0C0B0A",
    "msapplication-config": "/browserconfig.xml",
  },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const headerList = await headers()
  const locale = headerList.get('x-locale') === 'ja' ? 'ja' : 'en'

  return (
    <html lang={locale} className={`${geist.variable} dark`} suppressHydrationWarning>
      <head>
        {/* Theme flash prevention */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                if (location.hash && location.hash !== '#content') {
                  const root = document.documentElement;
                  root.classList.add('pending-fragment');
                  // If scripts fail, the full server-rendered page remains usable.
                  setTimeout(() => root.classList.remove('pending-fragment'), 2500);
                }
                try {
                  document.documentElement.classList.remove('light');
                  document.documentElement.classList.add('dark');
                  localStorage.setItem('theme', 'dark');
                } catch(e) {}
              })();
            `,
          }}
        />

        {/* DNS prefetch for external resources */}
        <link rel="dns-prefetch" href="https://www.google-analytics.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />

        {/* Structured Data */}
        <SiteIdentityStructuredData />

        {/* Additional performance hints */}
        <meta name="format-detection" content="telephone=no" />
      </head>
      <body className={`${geist.className} ${geistMono.variable} font-sans antialiased`} suppressHydrationWarning>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
