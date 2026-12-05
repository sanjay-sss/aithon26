import Image from "next/image";

// Two transparent PNGs in /public. Size either with a height class, e.g. className="h-12".
//  - "mark": the cross + pulse symbol (logo.png). In the app, the login page and the opening reveal.
//  - "name": the NINAIVU wordmark (Name_Logo.png). Top-left of the public home site.
export const LOGO_NAME = "Ninaivu";

const FILES = {
  mark: { src: "/logo.png", width: 551, height: 484 },
  name: { src: "/Name_Logo.png", width: 551, height: 126 },
} as const;

export function Logo({
  variant = "mark",
  className = "h-12",
  priority = false,
}: {
  variant?: keyof typeof FILES;
  className?: string;
  priority?: boolean;
}) {
  const f = FILES[variant];
  return <Image src={f.src} alt={LOGO_NAME} width={f.width} height={f.height} priority={priority} className={`w-auto ${className}`} />;
}
