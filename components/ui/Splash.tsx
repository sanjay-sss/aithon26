// Opening reveal: the logo appears at the centre with ripples, then the app opens outward from that point.
// Pure CSS (see "Splash" in globals.css): no timers, ends itself. The doctor view (/d/...) hides it with a style rule,
// because a clinician opening a QR link in an emergency should never wait.
import Image from "next/image";

export default function Splash() {
  return (
    <div aria-hidden className="splash fixed inset-0 z-[100] grid place-items-center bg-white">
      <span className="splash-ring" style={{ animationDelay: "0.25s" }} />
      <span className="splash-ring" style={{ animationDelay: "0.6s" }} />
      <span className="splash-ring" style={{ animationDelay: "0.95s" }} />
      <Image
        src="/logo.png"
        alt=""
        width={551}
        height={484}
        priority
        className="splash-logo relative h-auto w-[min(52vw,240px)]"
      />
    </div>
  );
}
