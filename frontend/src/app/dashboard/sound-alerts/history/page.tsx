"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface AlertEvent {
  id: string;
  category: string;
  description: string;
  confidence: number;
  model_version: string;
  status: string;
  detected_at: string;
}

export default function SoundAlertsHistoryPage() {
  const [events, setEvents] = useState<AlertEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch<AlertEvent[]>("/api/sound-alerts/history");
        setEvents(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function clearAll() {
    await apiFetch("/api/sound-alerts/history", { method: "DELETE" });
    setEvents([]);
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/sound-alerts"
              className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
            >
              <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
              Back
            </Link>
            <div>
              <h1 className="text-2xl font-bold">Sound Alert History</h1>
              <p className="text-sm text-[#74738A]">Your recorded environmental sound alerts</p>
            </div>
          </div>
          {events.length > 0 && (
            <button
              onClick={clearAll}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              Clear History
            </button>
          )}
        </div>

        {loading ? (
          <div className="h-32 rounded-2xl bg-white animate-pulse" />
        ) : events.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-10 text-center space-y-2">
            <Bell className="h-8 w-8 text-[#8065D8] mx-auto" />
            <p className="text-[#74738A]">No sound alerts recorded yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((ev) => (
              <div key={ev.id} className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold capitalize">{ev.category.replace("_", " ")}</p>
                  <p className="text-sm text-[#74738A]">{ev.description}</p>
                  <p className="text-xs text-[#74738A] mt-1">
                    Confidence: {Math.round(ev.confidence * 100)}% · {new Date(ev.detected_at).toLocaleString()}
                  </p>
                </div>
                <span className="rounded-full bg-[#F3F0FF] px-3 py-1 text-xs font-medium text-[#8065D8] capitalize">
                  {ev.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
