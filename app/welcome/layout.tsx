import { Fraunces } from "next/font/google";

// Shared shell for /welcome, /welcome/login and /welcome/signup (before sign-in).
// Palette from the design reference. No red/amber: the product must not look like triage.
const serif = Fraunces({ variable: "--font-welcome-serif", subsets: ["latin"] });

const palette = {
  "--c-primary": "#0F6E56",
  "--c-dark": "#085041",
  "--c-tint": "#E1F5EE",
  "--c-paper": "#FBFAF6",
  "--c-ink": "#1F2A37",
  "--c-muted": "#5A6572",
  "--c-line": "#E3E6DF",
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
