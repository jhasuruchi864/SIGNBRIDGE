"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function SoundAlertsSettingsPage() {
  const [threshold, setThreshold] = useState(0.7);
  const [cooldown, setCooldown] = useState(10);
  const [vibration, setVibration] = useState(true);
  const [visualStyle, setVisualStyle] = useState("banner");
  const [storeHistory, setStoreHistory] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const data = await apiFetch<{
        confidence_threshold: number;
        cooldown_seconds: number;
        enable_vibration: boolean;
        visual_alert_style: string;
        store_history: boolean;
      }>("/api/sound-alerts/preferences");
      setThreshold(data.confidence_threshold);
      setCooldown(data.cooldown_seconds);
      setVibration(data.enable_vibration);
      setVisualStyle(data.visual_alert_style);
      setStoreHistory(data.store_history);
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await apiFetch("/api/sound-alerts/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          confidence_threshold: threshold,
          cooldown_seconds: cooldown,
          enable_vibration: vibration,
          visual_alert_style: visualStyle,
          store_history: storeHistory,
        }),
      });
      setMessage("Sound alert preferences saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/sound-alerts"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Sound Alert Preferences</h1>
            <p className="text-sm text-[#74738A]">Configure sensitivity, cooldowns, vibration, and visual style</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="rounded-2xl bg-white border border-[#8065D8]/15 p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Detection Confidence Threshold ({Math.round(threshold * 100)}%)
            </label>
            <input
              type="range"
              min="0.3"
              max="0.95"
              step="0.05"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="w-full accent-[#8065D8]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Alert Cooldown ({cooldown}s)</label>
            <input
              type="number"
              min={1}
              max={300}
              value={cooldown}
              onChange={(e) => setCooldown(Number(e.target.value))}
              className="w-full rounded-xl border border-[#8065D8]/20 bg-[#FAF9FF] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Visual Alert Style</label>
            <select
              value={visualStyle}
              onChange={(e) => setVisualStyle(e.target.value)}
              className="w-full rounded-xl border border-[#8065D8]/20 bg-[#FAF9FF] px-3 py-2.5 text-sm"
            >
              <option value="banner">Standard Banner</option>
              <option value="high_contrast">High Contrast Banner</option>
              <option value="modal">Full Attention Modal</option>
            </select>
          </div>

          <label className="flex items-center justify-between text-sm font-medium">
            <span>Enable Device Vibration (where supported)</span>
            <input
              type="checkbox"
              checked={vibration}
              onChange={(e) => setVibration(e.target.checked)}
              className="h-4 w-4 accent-[#8065D8]"
            />
          </label>

          <label className="flex items-center justify-between text-sm font-medium">
            <span>Store Alert History</span>
            <input
              type="checkbox"
              checked={storeHistory}
              onChange={(e) => setStoreHistory(e.target.checked)}
              className="h-4 w-4 accent-[#8065D8]"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#6d52c7] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Preferences"}
          </button>

          {message && <p className="text-sm text-green-600 font-medium">{message}</p>}
        </form>
      </div>
    </div>
  );
}
