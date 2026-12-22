"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  SlidersHorizontal,
  User,
} from "lucide-react";

interface DashboardHeaderProps {
  userName: string;
  unreadCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileSidebar: () => void;
  onLogout: () => void;
}

export function DashboardHeader({
  userName,
  unreadCount,
  searchQuery,
  onSearchChange,
  onOpenMobileSidebar,
  onLogout,
}: DashboardHeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "SB";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-foreground hover:bg-primary/10 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
            Dashboard
          </h1>
        </div>

        {/* Search */}
        <div className="hidden max-w-sm flex-1 md:block">
          <label htmlFor="dashboard-search" className="sr-only">
            Search dashboard features
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="dashboard-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tools, lessons, or signs..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground"
            />
          </div>
        </div>

        {/* Right: Notifications & Profile Dropdown */}
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/notifications"
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative rounded-xl border border-border bg-background p-2 text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {unreadCount}
              </span>
            )}
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-2.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3F0FF] text-xs font-bold text-primary">
                {initials}
              </span>
              <span className="hidden max-w-[120px] truncate sm:inline">
                {userName}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-card p-1.5 shadow-lg"
              >
                <Link
                  href="#profile-summary"
                  role="menuitem"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-[#F3F0FF] hover:text-primary"
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>My Profile</span>
                </Link>
                <Link
                  href="/profile-setup"
                  role="menuitem"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-[#F3F0FF] hover:text-primary"
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  <span>Account Settings</span>
                </Link>
                <Link
                  href="/dashboard/settings/accessibility"
                  role="menuitem"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-[#F3F0FF] hover:text-primary"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>Accessibility Settings</span>
                </Link>
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDropdownOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
