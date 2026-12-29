"use client";

import Link from "next/link";
import {
  Bell,
  BookOpen,
  Briefcase,
  GraduationCap,
  Home,
  Languages,
  LogOut,
  MessageSquare,
  Settings,
  User,
  Users,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  unreadCount: number;
}

const SECTIONS = [
  {
    title: "MAIN",
    items: [
      { label: "Overview", href: "/dashboard", icon: Home, active: true },
      { label: "Smart Communication", href: "/dashboard/communication", icon: MessageSquare },
      { label: "Live Communication", href: "/dashboard/live-communication", icon: Video },
      { label: "Translator", href: "/dashboard/translator", icon: Languages },
      { label: "3D ISL Avatar", href: "/dashboard/isl-avatar", icon: Video },
      { label: "Smart ISL Practice", href: "/dashboard/isl-practice", icon: Video },
      { label: "Sound Alerts", href: "/dashboard/sound-alerts", icon: Bell },
      { label: "Sign Language Studio", href: "/dashboard/ai-sign-recognition", icon: Video },
      { label: "My Learning", href: "/dashboard/isl-academy", icon: BookOpen },
      { label: "Sign Dictionary", href: "#quick-access", icon: Languages },
    ],
  },
  {
    title: "EXPLORE",
    items: [
      { label: "Education", href: "/dashboard/education", icon: GraduationCap },
      { label: "Career Hub", href: "/dashboard/career", icon: Briefcase },
      { label: "Community", href: "/dashboard/community", icon: Users },
    ],
  },
];

export function DashboardSidebar({
  mobileOpen,
  onCloseMobile,
  onLogout,
  unreadCount,
}: DashboardSidebarProps) {
  const content = (
    <div className="flex h-full flex-col justify-between bg-card px-4 py-5">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-2">
          <Link href="/" className="text-xl font-bold tracking-tight text-foreground">
            Sign<span className="text-primary">Bridge</span>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-primary/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav aria-label="Dashboard Navigation" className="space-y-6">
          {SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {section.title}
              </p>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        onClick={onCloseMobile}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          item.active
                            ? "bg-[#F3F0FF] text-primary"
                            : "text-muted-foreground hover:bg-primary/5 hover:text-foreground"
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {/* ACCOUNT */}
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              ACCOUNT
            </p>
            <ul className="space-y-1">
              <li>
                <Link
                  href="/dashboard/messages"
                  onClick={onCloseMobile}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-foreground"
                >
                  <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Messages</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/notifications"
                  onClick={onCloseMobile}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-foreground"
                >
                  <span className="flex items-center gap-3">
                    <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Notifications</span>
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              </li>
              <li>
                <Link
                  href="/profile-setup"
                  onClick={onCloseMobile}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-foreground"
                >
                  <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Settings</span>
                </Link>
              </li>
              <li>
                <Link
                  href="#profile-summary"
                  onClick={onCloseMobile}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-foreground"
                >
                  <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>My Profile</span>
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </li>
            </ul>
          </div>
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-border bg-card shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
