// Shared navigation config for the caregiver app (Sidebar on desktop, BottomNav on phones).

/**
 * Routes that render WITHOUT the caregiver app chrome (header, sidebar, bottom tabs):
 * the doctor view, the mockup, and the public marketing / sign-in pages.
 * Marketing or sign-in on a new path? Add the path here.
 */
const CHROMELESS = ["/d/", "/mockup", "/welcome", "/signin", "/sign-in", "/login", "/signup"];

export function hasAppChrome(pathname: string) {
  return !CHROMELESS.some((p) => pathname.startsWith(p));
}

export const ICONS = {
  home: "M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  records: "M6 3h9l4 4v14H6z M14 3v5h5",
  visit: "M4 6h16M4 12h16M4 18h10",
  chat: "M4 5h16v11H9l-5 4z",
} as const;

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
