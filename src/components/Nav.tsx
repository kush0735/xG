"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Board" }, { href: "/picks", label: "Picks" }, { href: "/value", label: "Value" },
  { href: "/results", label: "Results" }, { href: "/teams", label: "Teams" }, { href: "/lab", label: "Model lab" }, { href: "/settings", label: "Settings" },
];
const PHONE = ["/", "/picks", "/value", "/results", "/settings"];
const active = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/match") : path.startsWith(href));

export function TopNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="hidden flex-wrap gap-1 md:flex">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href}
          className={`rounded-lg px-3 py-2 text-sm ${active(path, i.href) ? "bg-[#17223b] font-semibold text-ink" : "font-medium text-muted hover:text-ink"}`}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-deep/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {ITEMS.filter((i) => PHONE.includes(i.href)).map((i) => (
        <Link key={i.href} href={i.href} className={`py-3 text-center text-[11px] font-semibold ${active(path, i.href) || (i.href === "/settings" && (path.startsWith("/teams") || path.startsWith("/lab"))) ? "text-acc" : "text-muted"}`}>
          {i.href === "/settings" ? "More" : i.label}
        </Link>
      ))}
    </nav>
  );
}
