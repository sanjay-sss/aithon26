import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans, Noto_Sans_Tamil } from "next/font/google";
import AuthGate from "@/components/ui/AuthGate";
import BottomNav from "@/components/ui/BottomNav";
import RouteLoader from "@/components/ui/RouteLoader";
import Splash from "@/components/ui/Splash";
import Sidebar from "@/components/ui/Sidebar";
import SiteHeader from "@/components/ui/SiteHeader";
import "./globals.css";

const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["500"] });
const notoTamil = Noto_Sans_Tamil({ variable: "--font-tamil", subsets: ["tamil"] });

export const metadata: Metadata = {
  title: "Ninaivu – ready before, trusted during",
  description: "Medical history across providers, cited to source.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the tab bar respect the phone's home-indicator area
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${plex.variable} ${plexMono.variable} ${notoTamil.variable} h-full antialiased`}>
      <body className="min-h-full lg:flex">
        <Splash />
        {/* usePathname() needs a Suspense boundary in this Next version */}
        <Suspense fallback={null}>
          <RouteLoader />
          {/* Caregiver screens need sign-in (or "Continue to the demo"); marketing, login and doctor view are public. */}
          <AuthGate>
            <Sidebar />
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
            <SiteHeader />
          {/* A page can ask for the wide layout (dashboard) by rendering an element with data-wide. */}
          <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-32 pt-5 has-[[data-wide]]:max-w-6xl lg:px-8 lg:py-8 lg:pb-8">
            {children}
          </main>
        </div>
            <BottomNav />
          </AuthGate>
        </Suspense>
      </body>
    </html>
  );
}
