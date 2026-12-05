import { Fraunces } from "next/font/google";

// Shared shell for /welcome, /welcome/login and /welcome/signup (before sign-in).
// Palette from the design reference. No red/amber: the product must not look like triage.
const serif = Fraunces({ variable: "--font-welcome-serif", subsets: ["latin"] });

const palette = {
  // White + saffron. Saffron only for brand and actions; clinical colours (violet / green / blue) unchanged.
  "--c-primary": "#C2410C", // deep saffron: logo, main buttons
  "--c-dark": "#9A3412", // button hover
  "--c-tint": "#FFF4ED", // saffron mist: soft highlights
  "--c-paper": "#FFFFFF", // page background
  "--c-ivory": "#FAF7F2", // section background
  "--c-ink": "#1C1917",
  "--c-muted": "#57534E",
  "--c-line": "#E7E5E4",
  "--c-source": "#534AB7",
  "--c-source-soft": "#EEEDFE",
  "--c-ok": "#3B6D11",
  "--c-ok-soft": "#EAF3DE",
  "--c-check": "#185FA5",
  "--c-check-soft": "#E6F1FB",
} as React.CSSProperties;

export default function WelcomeLayout({ children }: { children: React.ReactNode }) {
  return (
    // Fixed layer so the app header from the root layout does not show before sign-in.
    <div
      style={palette}
      className={`${serif.variable} fixed inset-0 z-50 overflow-y-auto bg-[var(--c-paper)] text-[var(--c-ink)]`}
    >
      {children}
    </div>
  );
}
