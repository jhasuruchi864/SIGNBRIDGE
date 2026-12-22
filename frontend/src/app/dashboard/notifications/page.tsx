"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface NotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function NotificationsCenterPage() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    apiFetch<{ items: NotificationItem[] }>("/api/notifications")
      .then((res) => setItems(res.items))
      .catch(() => router.push("/login"));
  }, [router]);

  const markRead = async (id: string) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: "PUT" });
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const markAllRead = async () => {
    await apiFetch("/api/notifications/read-all", { method: "PUT" });
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const deleteItem = async (id: string) => {
    await apiFetch(`/api/notifications/${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((n) => n.id !== id));
  };

  const visible =
    filter === "unread" ? items.filter((i) => !i.is_read) : items;

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <h1 className="text-lg font-bold sm:text-xl">Notification Center</h1>
          </div>

          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Mark All Read</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              filter === "all"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card"
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              filter === "unread"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card"
            }`}
          >
            Unread ({items.filter((i) => !i.is_read).length})
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
            <Bell className="mx-auto h-8 w-8 text-primary" />
            <p className="mt-2 text-sm text-muted-foreground">
              You&apos;re all caught up! No notifications here.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {visible.map((n) => (
              <li
                key={n.id}
                className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${
                  n.is_read
                    ? "border-border bg-card"
                    : "border-primary/30 bg-primary/5"
                }`}
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase text-primary">
                    {n.category}
                  </span>
                  <p className="font-semibold text-sm">{n.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteItem(n.id)}
                    aria-label="Delete notification"
                    className="text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
