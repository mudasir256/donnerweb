"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UserPlus,
  Calendar,
  CalendarDays,
  Moon,
  Beef,
  Users,
  FileText,
  Settings,
  Heart,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/add-donor", label: "Add Donor", icon: UserPlus },
  { href: "/import", label: "Import Donors", icon: Upload },
  { href: "/monthly", label: "Monthly", icon: Calendar },
  { href: "/yearly", label: "Yearly", icon: CalendarDays },
  { href: "/ramzan", label: "Ramzan Rashan", icon: Moon },
  { href: "/qurbani", label: "Qurbani", icon: Beef },
  { href: "/reference", label: "Reference Members", icon: Users },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col bg-emerald-900 text-white shadow-xl">
      <div className="flex items-center gap-3 border-b border-emerald-800 px-6 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700">
          <Heart className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-sm font-bold leading-tight">Helpline Welfare</h1>
          <p className="text-xs text-emerald-300">Donor Management</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-emerald-700 text-white"
                      : "text-emerald-200 hover:bg-emerald-800 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-emerald-800 px-6 py-4">
        <p className="text-xs text-emerald-400">Offline • Local Storage</p>
      </div>
    </aside>
  );
}
