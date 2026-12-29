"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function ISLPracticeSettingsPage() {
  const [showOverlay, setShowOverlay] = useState(true);
  const [enableGamification, setEnableGamification] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const data = await apiFetch<{
        show_landmark_overlay: boolean;
        enable_gamification: boolean;
        playback_speed: number;
      }>("/api/isl-practice/preferences");
      setShowOverlay(data.show_landmark_overlay);
      setEnableGamification(data.enable_gamification);
      setPlaybackSpeed(data.playback_speed);
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await apiFetch("/api/isl-practice/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          show_landmark_overlay: showOverlay,
          enable_gamification: enableGamification,
          playback_speed: playbackSpeed,
        }),
      });
      setMessage("Practice preferences saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/isl-practice"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Practice Settings</h1>
            <p className="text-sm text-[#74738A]">Customize hand overlay, playback speed, and gamification</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="rounded-2xl bg-white border border-[#8065D8]/15 p-6 space-y-5">
          <label className="flex items-center justify-between gap-4 text-sm font-medium">
            <span>Show Hand Landmark Overlay</span>
            <input
              type="checkbox"
              checked={showOverlay}
              onChange={(e) => setShowOverlay(e.target.checked)}
              className="h-4 w-4 accent-[#8065D8]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm font-medium">
            <span>Enable Achievements & Badges</span>
            <input
              type="checkbox"
              checked={enableGamification}
              onChange={(e) => setEnableGamification(e.target.checked)}
              className="h-4 w-4 accent-[#8065D8]"
            />
          </label>

          <div>
            <label className="block text-sm font-medium mb-1.5">Default Reference Speed ({playbackSpeed}x)</label>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.25"
              value={playbackSpeed}
              onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
              className="w-full accent-[#8065D8]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#6d52c7] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </button>

          {message && <p className="text-sm text-green-600 font-medium">{message}</p>}
        </form>
      </div>
    </div>
  );
}
