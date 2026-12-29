"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Play } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface HistoryItem {
  id: number;
  sign_id: number;
  viewed_at: string;
  sign: {
    id: number;
    word: string;
    category: string;
  };
}

export default function ISLAvatarHistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch<HistoryItem[]>("/api/isl-avatar/history");
        setHistory(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/isl-avatar"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back to Studio
          </Link>
          <div>
            <h1 className="text-2xl font-bold">3D Sign History</h1>
            <p className="text-sm text-[#74738A]">Recently viewed ISL 3D animations</p>
          </div>
        </div>

        {loading ? (
          <div className="h-32 rounded-2xl bg-white animate-pulse" />
        ) : history.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-10 text-center space-y-2">
            <Clock className="h-8 w-8 text-[#8065D8] mx-auto" />
            <p className="text-[#74738A]">No 3D sign history recorded yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-semibold">{item.sign.word}</p>
                  <p className="text-xs text-[#74738A] capitalize">
                    {item.sign.category} · {new Date(item.viewed_at).toLocaleString()}
                  </p>
                </div>
                <Link
                  href={`/dashboard/isl-avatar?sign=${item.sign_id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3F0FF] px-3 py-2 text-sm font-medium text-[#8065D8] hover:bg-[#8065D8] hover:text-white transition"
                >
                  <Play className="h-4 w-4" />
                  Replay
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
