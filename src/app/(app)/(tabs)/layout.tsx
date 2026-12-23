import type { ReactNode } from "react";
import { BottomNav, type BottomNavItem } from "@/components/ui/BottomNav";
import { Stitch } from "@/components/ui/Stitch";

function NavIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const NAV_ITEMS: BottomNavItem[] = [
  {
    href: "/",
    label: "tulis",
    icon: (
      <NavIcon>
        <path d="M4 20h4L19 9l-4-4L4 16z" />
      </NavIcon>
    ),
  },
  {
    href: "/kalender",
    label: "kalender",
    icon: (
      <NavIcon>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </NavIcon>
    ),
  },
  {
    href: "/arsip",
    label: "arsip",
    icon: (
      <NavIcon>
        <path d="M5 4h11l3 3v13H5z" />
        <path d="M9 10h6M9 14h6" />
      </NavIcon>
    ),
  },
  {
    href: "/pengaturan",
    label: "pengaturan",
    icon: (
      <NavIcon>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
      </NavIcon>
    ),
  },
];

// 4 layar tab: isi bergulir di antara dua garis jahitan, navigasi selalu terlihat
export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex h-[calc(100dvh-var(--demo-banner-h,0px))] flex-col">
      <Stitch className="mx-4 mt-11" />
      <main className="flex-1 overflow-y-auto px-5 pt-3 pb-4">{children}</main>
      <Stitch className="mx-4 mt-3.5" />
      <BottomNav label="navigasi utama" items={NAV_ITEMS} />
    </div>
  );
}
