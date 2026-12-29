"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface HistoryItem {
  id: string;
  source_language: string;
  target_language: string;
  source_text: string;
  translated_text: string;
  created_at: string;
}

export default function TranslatorHistoryPage() {
  const router = useRouter();
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    apiFetch<HistoryItem[]>("/api/translator/history")
      .then(setItems)
      .catch(() => router.push("/login"));
  }, [router]);

  const deleteItem = async (id: string) => {
    await apiFetch(`/api/translator/history/${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearAll = async () => {
    await apiFetch("/api/translator/history", { method: "DELETE" });
    setItems([]);
  };

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/translator" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Link>
            <h1 className="text-lg font-bold">Translation History</h1>
          </div>
          {items.length > 0 && (
            <button type="button" onClick={clearAll} className="text-xs font-medium text-red-600 hover:underline">
              Clear All
            </button>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6 space-y-3">
        {items.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No saved translation history yet.
          </p>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 text-sm">
              <div>
                <p className="text-xs font-semibold text-primary">
                  {item.source_language} &rarr; {item.target_language}
                </p>
                <p className="font-medium">{item.source_text}</p>
                <p className="text-muted-foreground">{item.translated_text}</p>
              </div>
              <button type="button" onClick={() => deleteItem(item.id)} aria-label="Delete" className="text-red-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
