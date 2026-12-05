import type { Metadata } from "next";
import "./mockup.css";

// Fonts come from the root layout (--font-plex, --font-plex-mono, --font-tamil).
export const metadata: Metadata = { title: "App mockup – Ninaivu", robots: { index: false } };

export default function MockupLayout({ children }: LayoutProps<"/mockup">) {
  return <div className="mk">{children}</div>;
}
