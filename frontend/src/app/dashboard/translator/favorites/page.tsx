"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface FavoriteItem {
  id: string;
  source_language: string;
  target_language: string;
  source_text: string;
  translated_text: string;
}

export default function TranslatorFavoritesPage() {
  const router = useRouter();
  const [items, setItems] = useState<FavoriteItem[]>([]);

  useEffect(() => {
    apiFetch<FavoriteItem[]>("/api/translator/favorites")
      .then(setItems)
      .catch(() => router.push("/login"));
  }, [router]);

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <Link href="/dashboard/translator" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
          <h1 className="text-lg font-bold">Saved Translations &amp; Favorites</h1>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6 space-y-3">
        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
            <Star className="mx-auto h-8 w-8 text-primary" />
            <p className="mt-2 text-sm text-muted-foreground">No favorite translations yet.</p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border bg-card p-4 text-sm">
              <p className="text-xs font-semibold text-primary">
                {item.source_language} &rarr; {item.target_language}
              </p>
              <p className="font-medium">{item.source_text}</p>
              <p className="text-muted-foreground">{item.translated_text}</p>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
