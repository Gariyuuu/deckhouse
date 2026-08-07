"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const PRIMARY_NAV = [
  { href: "/play", label: "Play" },
  { href: "/career", label: "Career" },
  { href: "/leaderboards", label: "Leaderboards" },
  { href: "/tutorials", label: "Tutorials" },
  { href: "/themes", label: "Themes" },
  { href: "/patch-notes", label: "Patch Notes" },
] as const;

export function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={cn("flex items-center gap-1", className)}>
      {PRIMARY_NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
