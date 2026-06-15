"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MonitorSmartphone,
  CalendarClock,
  Film,
  Users,
  KeyRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { canManageApiKeys, isAdminOrSuper, isSuperadmin, useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  visible: (u: User | null) => boolean;
}

const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, visible: () => true },
  { href: "/screens", label: "Screens", icon: MonitorSmartphone, visible: () => true },
  { href: "/bookings", label: "Bookings", icon: CalendarClock, visible: () => true },
  { href: "/content", label: "Content", icon: Film, visible: isAdminOrSuper },
  {
    href: "/users",
    label: "Users",
    icon: Users,
    visible: (u) => isAdminOrSuper(u),
  },
  {
    href: "/api-keys",
    label: "API Keys",
    icon: KeyRound,
    visible: (u) => canManageApiKeys(u),
  },
];

export function Sidebar() {
  const { user } = useAuth();
  const pathname = usePathname();
  // mark isSuperadmin import as used (kept for clarity / future use)
  void isSuperadmin;

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-[var(--color-border)] bg-white">
      <div className="flex items-center gap-2 px-5 py-5">
        <Image
          src="/mark-ai-logo.png"
          alt="Mark AI"
          width={36}
          height={36}
          className="h-9 w-9 object-contain"
        />
        <div className="leading-tight">
          <p className="text-sm font-bold brand-gradient-text">Mark AI</p>
          <p className="text-[11px] text-gray-400">Signage CMS</p>
        </div>
      </div>

      <nav className="thin-scroll flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {NAV.filter((item) => item.visible(user)).map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-3 text-[11px] text-gray-400">
        v0.1 • {user?.role}
      </div>
    </aside>
  );
}
