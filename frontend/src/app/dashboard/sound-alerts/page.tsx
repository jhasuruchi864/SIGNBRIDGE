"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bell, Clock, Mic, Settings, ShieldAlert, Sliders } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface SummaryData {
  total_events: number;
  total_sessions: number;
  enabled_categories: string[];
  model_configured: boolean;
  model_message: string;
}

export default function SoundAlertsDashboardPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch<SummaryData>("/api/sound-alerts/summary");
        setSummary(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Smart Sound & Environment Alerts</h1>
            <p className="text-sm text-[#74738A] mt-1">
              Visual, vibration, and browser alerts for environmental sounds.
            </p>
          </div>
          <Link
            href="/dashboard/sound-alerts/live"
            className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6d52c7] transition"
          >
            <Mic className="h-4 w-4" />
            Open Live Monitor
          </Link>
        </div>

        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
          <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Life-Safety Notice</p>
            <p className="mt-0.5">
              This feature does not replace certified smoke alarms, carbon monoxide detectors, or emergency services.
              Sound classification can produce false positives and false negatives.
            </p>
          </div>
        </div>

        {!loading && summary && !summary.model_configured && (
          <div className="rounded-2xl border border-[#8065D8]/25 bg-[#F3F0FF] p-4 flex items-start gap-3 text-sm">
            <AlertTriangle className="h-5 w-5 text-[#8065D8] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#8065D8]">Sound Classification Model Not Configured</p>
              <p className="text-[#242337] mt-0.5">{summary.model_message}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-5">
            <Bell className="h-5 w-5 text-[#8065D8] mb-2" />
            <p className="text-xs text-[#74738A]">Detected Alerts</p>
            <p className="text-2xl font-bold">{loading ? "—" : summary?.total_events ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-5">
            <Mic className="h-5 w-5 text-[#8065D8] mb-2" />
            <p className="text-xs text-[#74738A]">Monitoring Sessions</p>
            <p className="text-2xl font-bold">{loading ? "—" : summary?.total_sessions ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-5">
            <Sliders className="h-5 w-5 text-[#8065D8] mb-2" />
            <p className="text-xs text-[#74738A]">Enabled Categories</p>
            <p className="text-2xl font-bold">{loading ? "—" : summary?.enabled_categories.length ?? 0}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/dashboard/sound-alerts/history" className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 hover:border-[#8065D8] transition flex items-center gap-3">
            <Clock className="h-5 w-5 text-[#8065D8]" />
            <span className="text-sm font-medium">Alert History</span>
          </Link>
          <Link href="/dashboard/sound-alerts/settings" className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 hover:border-[#8065D8] transition flex items-center gap-3">
            <Settings className="h-5 w-5 text-[#8065D8]" />
            <span className="text-sm font-medium">Alert Preferences</span>
          </Link>
          <Link href="/dashboard/sound-alerts/devices" className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 hover:border-[#8065D8] transition flex items-center gap-3">
            <Mic className="h-5 w-5 text-[#8065D8]" />
            <span className="text-sm font-medium">Audio Devices & Support</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
