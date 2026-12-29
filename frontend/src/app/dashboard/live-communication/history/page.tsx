"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface CallHistoryItem {
  id: string;
  meeting_title: string;
  status: string;
  duration_seconds: number;
  ended_at: string;
}

export default function CallHistoryPage() {
  const router = useRouter();
  const [items, setItems] = useState<CallHistoryItem[]>([]);

  useEffect(() => {
    apiFetch<CallHistoryItem[]>("/api/video-call-history")
      .then(setItems)
      .catch(() => router.push("/login"));
  }, [router]);

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <Link
            href="/dashboard/live-communication"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
          <h1 className="text-lg font-bold">Call History</h1>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6 space-y-3">
        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
            <History className="mx-auto h-8 w-8 text-primary" />
            <p className="mt-2 text-sm text-muted-foreground">No call history yet.</p>
          </div>
        ) : (
          items.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 text-sm"
            >
              <div>
                <p className="font-semibold">{c.meeting_title}</p>
                <p className="text-xs text-muted-foreground">
                  {c.status} &bull; {new Date(c.ended_at).toLocaleString()}
                </p>
              </div>
              <span className="text-xs text-muted-foreground">{c.duration_seconds}s</span>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
