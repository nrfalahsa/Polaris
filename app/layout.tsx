import type { Metadata } from "next";
import Script from "next/script";
import { headers } from "next/headers";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Toaster } from "sonner";
import "./globals.css";
import "../public/materi-base.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'https://polaris.oneclash.xyz'),
  title: {
    default: "Polaris",
    template: "%s | Polaris",
  },
  description:
    "Pusat navigasi rangkuman materi kuliah — terorganisir per semester dan mata kuliah.",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Polaris",
    description: "Personal Learning Management System untuk mahasiswa.",
    type: "website",
  },
  twitter: {
    card: "summary",
  },
  icons: {
    icon: [
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' }
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }
    ],
  },
  manifest: '/site.webmanifest',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Set by proxy.ts on every request (see the CSP comment there for why).
  // next-themes injects an inline <script> to prevent a flash of the wrong
  // theme before hydration; under our nonce+strict-dynamic CSP that script
  // needs a matching nonce to be allowed to run.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body className="antialiased" suppressHydrationWarning>
        <Script
          id="mathjax-config"
          src="/mathjax-config.js"
          strategy="afterInteractive"
          nonce={nonce}
        />
        <Script
          src="https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-mml-chtml.min.js"
          integrity="sha384-M5jmNxKC9EVnuqeMwRHvFuYUE8Hhp0TgBruj/GZRkYtiMrCRgH7yvv5KY+Owi7TW"
          crossOrigin="anonymous"
          strategy="afterInteractive"
          nonce={nonce}
        />
        <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem nonce={nonce}>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
