import Script from "next/script";
import type { Metadata, Viewport } from "next";
import ServiceWorkerRegistrar from "./components/ServiceWorkerRegistrar";
import ClientProviders from "./components/ClientProviders";
import InstallBanner from "./components/InstallBanner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ürün Ara",
  description: "Mağazada ürün arama uygulaması",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Ürün Ara",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#667eea",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className="h-full">
      <head>
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-45WGM4W8SZ" strategy="afterInteractive" />
        <Script id="gtag-init" strategy="afterInteractive">{`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-45WGM4W8SZ');
        `}</Script>
        {/* Yükleme olayı React yüklenmeden önce gelebilir; kaçmasın diye en başta yakalanır.
            InstallBanner bunu window.__kurulumOlayi'ndan okur. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__kurulumOlayi=e;window.dispatchEvent(new Event('kurulum-hazir'));});",
          }}
        />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ServiceWorkerRegistrar />
        <ClientProviders>{children}</ClientProviders>
        <InstallBanner />
      </body>
    </html>
  );
}
