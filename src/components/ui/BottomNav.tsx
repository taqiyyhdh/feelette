"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export type BottomNavItem = {
  href: string;
  label: string;
  icon: ReactNode;
};

function isActive(pathname: string, href: string): boolean {
  // "/" hanya aktif di beranda; menu lain juga aktif untuk sub-halamannya
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav({ items, label }: { items: BottomNavItem[]; label: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={label}
      className="grid shrink-0 grid-cols-4 pt-1 pb-[max(8px,env(safe-area-inset-bottom))]"
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "flex min-h-[64px] flex-col items-center justify-center gap-0.5 font-hand text-[17px] leading-none",
              "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-line",
              active ? "text-accent" : "text-body",
            )}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
