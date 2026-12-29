"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface SessionHistoryItem {
  id: string;
  sign_word: string;
  category: string;
  mode: string;
  status: string;
  duration_seconds: number;
  created_at: string;
}

export default function ISLPracticeHistoryPage() {
  const [sessions, setSessions] = useState<SessionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch<SessionHistoryItem[]>("/api/isl-practice/sessions");
        setSessions(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function deleteSession(id: string) {
    await apiFetch(`/api/isl-practice/sessions/${id}`, { method: "DELETE" });
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/isl-practice"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Practice History</h1>
            <p className="text-sm text-[#74738A]">Manage your saved ISL practice sessions</p>
          </div>
        </div>

        {loading ? (
          <div className="h-32 rounded-2xl bg-white animate-pulse" />
        ) : sessions.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-10 text-center space-y-2">
            <Clock className="h-8 w-8 text-[#8065D8] mx-auto" />
            <p className="text-[#74738A]">No practice sessions recorded yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => (
              <div key={s.id} className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">{s.sign_word}</p>
                  <p className="text-xs text-[#74738A] capitalize">
                    {s.mode} · {s.status} · {s.duration_seconds}s · {new Date(s.created_at).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => deleteSession(s.id)}
                  aria-label="Delete session"
                  className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
