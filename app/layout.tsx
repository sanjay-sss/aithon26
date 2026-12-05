import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans, Noto_Sans_Tamil } from "next/font/google";
import BottomNav from "@/components/ui/BottomNav";
import Sidebar from "@/components/ui/Sidebar";
import SiteHeader from "@/components/ui/SiteHeader";
import "./globals.css";

const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["500"] });
const notoTamil = Noto_Sans_Tamil({ variable: "--font-tamil", subsets: ["tamil"] });

export const metadata: Metadata = {
  title: "Ramesh's Records – ready before, trusted during",
  description: "Medical history across providers, cited to source. Demo with synthetic data.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the bottom tab bar respect the iPhone home indicator
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${plex.variable} ${plexMono.variable} ${notoTamil.variable} h-full antialiased`}>
      <body className="min-h-full lg:flex">
        {/* usePathname() needs a Suspense boundary in this Next version */}
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <Suspense fallback={null}>
            <SiteHeader />
          </Suspense>
          {/* A page can ask for the wide layout (dashboard) by rendering an element with data-wide. */}
          {/* Bottom padding clears the phone tab bar (--nav-h is 0 on desktop). */}
          <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-[calc(var(--nav-h)+2rem)] has-[[data-wide]]:max-w-6xl lg:px-8 lg:py-8">
            {children}
          </main>
          <Suspense fallback={null}>
            <BottomNav />
          </Suspense>
        </div>
      </body>
    </html>
  );
}
