import type { Metadata, Viewport } from 'next'
import './globals.css'
import { cn } from "@/lib/utils";
import { AhrefsAnalytics } from "@/components/ahrefs-analytics";
import { GoogleAnalytics } from "@/components/google-analytics";
import { getSiteUrl, siteConfig } from "@/lib/site";
import { Toaster } from "@/components/ui/sonner";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  authors: [{ name: 'ferminrp' }],
  creator: 'ferminrp',
  applicationName: siteConfig.name,
  referrer: 'origin-when-cross-origin',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: siteConfig.locale,
    url: '/',
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.title,
    description: siteConfig.description,
    images: [siteConfig.ogImage.url],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: siteConfig.name,
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Paint under the notch / home indicator; content is padded back with env(safe-area-inset-*).
  viewportFit: 'cover',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
}

const TIMELESS_PRELOADS = [
  '/fonts/timeless/TimelessSans-GroteskRegular.woff2',
  '/fonts/timeless/TimelessSans-GroteskMedium.woff2',
  '/fonts/timeless/TimelessSans-GroteskSemibold.woff2',
] as const

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es-AR" className={cn("font-sans")}>
      <head>
        {/* Fetch the Timeless weights in parallel with the stylesheet instead of
            after it is parsed, so text swaps to the final font sooner. The
            metric-matched fallback in globals.css keeps the swap shift-free. */}
        {TIMELESS_PRELOADS.map((href) => (
          <link
            key={href}
            rel="preload"
            href={href}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
      </head>
      <body className="antialiased">
        {children}
        {/* Mobile toasts sit above the bottom tab bar (0px on md+). */}
        <Toaster
          offset={{ bottom: 'calc(var(--bottom-nav-height, 0px) + 24px)' }}
          mobileOffset={{ bottom: 'calc(var(--bottom-nav-height, 0px) + 16px)' }}
        />
        <ServiceWorkerRegistration />
        {process.env.NODE_ENV === 'production' && (
          <>
            <GoogleAnalytics />
            <AhrefsAnalytics />
          </>
        )}
      </body>
    </html>
  )
}
