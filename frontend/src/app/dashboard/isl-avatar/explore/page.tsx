"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Play, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface SignItem {
  id: number;
  word: string;
  category: string;
  difficulty: string;
  description: string;
  is_verified_isl: boolean;
  animation_type: string;
}

export default function ISLAvatarExplorePage() {
  const [signs, setSigns] = useState<SignItem[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await apiFetch<SignItem[]>("/api/isl-avatar/signs");
        setSigns(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const categories = ["all", ...Array.from(new Set(signs.map((s) => s.category)))];
  const filtered = signs.filter((s) => {
    const matchesCat = category === "all" || s.category === category;
    const matchesQ = !query.trim() || s.word.toLowerCase().includes(query.toLowerCase()) || s.description.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQ;
  });

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/isl-avatar"
              className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium text-[#242337] hover:bg-[#F3F0FF]"
            >
              <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
              Back to Studio
            </Link>
            <div>
              <h1 className="text-2xl font-bold">Explore ISL 3D Signs</h1>
              <p className="text-sm text-[#74738A]">Browse verified Indian Sign Language vocabulary animations</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#74738A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ISL signs..."
              className="w-full rounded-xl border border-[#8065D8]/20 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8065D8]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium capitalize transition ${
                  category === cat
                    ? "bg-[#8065D8] text-white"
                    : "bg-white border border-[#8065D8]/20 text-[#242337] hover:bg-[#F3F0FF]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 rounded-2xl bg-white border border-[#8065D8]/10 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-10 text-center">
            <p className="text-[#74738A]">No ISL signs matched your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((sign) => (
              <div
                key={sign.id}
                className="rounded-2xl bg-white border border-[#8065D8]/15 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F0FF] px-2.5 py-0.5 text-xs font-medium text-[#8065D8] capitalize">
                      {sign.category}
                    </span>
                    <span className="text-xs text-[#74738A] capitalize">{sign.difficulty}</span>
                  </div>
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    {sign.word}
                    {sign.is_verified_isl && <Sparkles className="h-4 w-4 text-[#8065D8]" />}
                  </h2>
                  <p className="mt-1 text-sm text-[#74738A] line-clamp-2">{sign.description}</p>
                </div>
                <Link
                  href={`/dashboard/isl-avatar?sign=${sign.id}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8065D8] px-4 py-2 text-sm font-medium text-white hover:bg-[#6d52c7] transition"
                >
                  <Play className="h-4 w-4" />
                  Open in 3D Studio
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
