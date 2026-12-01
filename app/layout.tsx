import type { Metadata, Viewport } from "next";
import { SettingsProvider } from "@/features/settings/settings-context";
import { JapProvider } from "@/features/jap/JapProvider";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Naam Jap",
    template: "%s · Naam Jap",
  },
  description: "Practise daily Naam Jap, count mantras and complete digital malas.",
  applicationName: "Naam Jap",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Naam Jap",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf6ec" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1410" },
  ],
  width: "device-width",
  initialScale: 1,
};

// Runs before first paint so the saved theme applies without a light-to-dark flash.
const themeInitScript = `(function(){try{var s=JSON.parse(localStorage.getItem("naamjap:settings")||"{}");var c=s.theme||"system";var d=c==="dark"||(c==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light");}catch(e){document.documentElement.setAttribute("data-theme","light");}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-bg text-ink">
        <SettingsProvider>
          <JapProvider>{children}</JapProvider>
        </SettingsProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
