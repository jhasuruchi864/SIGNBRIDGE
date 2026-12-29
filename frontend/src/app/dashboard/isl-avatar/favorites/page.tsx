"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart, Play, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface FavoriteItem {
  id: number;
  sign_id: number;
  sign: {
    id: number;
    word: string;
    category: string;
    description: string;
  };
}

export default function ISLAvatarFavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFavorites() {
      setLoading(true);
      try {
        const data = await apiFetch<FavoriteItem[]>("/api/isl-avatar/favorites");
        setFavorites(data);
      } finally {
        setLoading(false);
      }
    }
    loadFavorites();
  }, []);

  async function removeFavorite(signId: number) {
    await apiFetch(`/api/isl-avatar/favorites/${signId}`, {
      method: "DELETE",
    });
    setFavorites((prev) => prev.filter((f) => f.sign_id !== signId));
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/isl-avatar"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back to Studio
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Saved ISL Signs</h1>
            <p className="text-sm text-[#74738A]">Quick access to your favorite 3D ISL animations</p>
          </div>
        </div>

        {loading ? (
          <div className="h-32 rounded-2xl bg-white animate-pulse" />
        ) : favorites.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-10 text-center space-y-3">
            <Heart className="h-8 w-8 text-[#8065D8] mx-auto" />
            <p className="text-[#74738A]">No favorite ISL signs saved yet.</p>
            <Link
              href="/dashboard/isl-avatar/explore"
              className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-4 py-2 text-sm font-medium text-white"
            >
              Explore Signs
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {favorites.map((fav) => (
              <div key={fav.id} className="rounded-2xl bg-white border border-[#8065D8]/15 p-5 flex flex-col justify-between gap-4">
                <div>
                  <span className="inline-block rounded-full bg-[#F3F0FF] px-2.5 py-0.5 text-xs font-medium text-[#8065D8] capitalize mb-2">
                    {fav.sign.category}
                  </span>
                  <h2 className="text-lg font-semibold">{fav.sign.word}</h2>
                  <p className="text-sm text-[#74738A] mt-1">{fav.sign.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/dashboard/isl-avatar?sign=${fav.sign_id}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#8065D8] px-3 py-2 text-sm font-medium text-white hover:bg-[#6d52c7]"
                  >
                    <Play className="h-4 w-4" />
                    Play in 3D
                  </Link>
                  <button
                    onClick={() => removeFavorite(fav.sign_id)}
                    aria-label="Remove favorite"
                    className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
