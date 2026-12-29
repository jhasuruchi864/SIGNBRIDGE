"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function ISLAvatarSettingsPage() {
  const [defaultSpeed, setDefaultSpeed] = useState(1.0);
  const [backgroundTheme, setBackgroundTheme] = useState("lavender");
  const [cameraAngle, setCameraAngle] = useState("front");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const data = await apiFetch<{ default_speed?: number; background_theme?: string; camera_angle?: string }>("/api/isl-avatar/preferences");
      setDefaultSpeed(data.default_speed ?? 1.0);
      setBackgroundTheme(data.background_theme ?? "lavender");
      setCameraAngle(data.camera_angle ?? "front");
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await apiFetch("/api/isl-avatar/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          default_speed: defaultSpeed,
          background_theme: backgroundTheme,
          camera_angle: cameraAngle,
        }),
      });
      setMessage("Avatar preferences saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/isl-avatar"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back to Studio
          </Link>
          <div>
            <h1 className="text-2xl font-bold">3D Avatar Settings</h1>
            <p className="text-sm text-[#74738A]">Customize playback speed, camera angle, and studio theme</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="rounded-2xl bg-white border border-[#8065D8]/15 p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1.5">Default Playback Speed ({defaultSpeed}x)</label>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.25"
              value={defaultSpeed}
              onChange={(e) => setDefaultSpeed(parseFloat(e.target.value))}
              className="w-full accent-[#8065D8]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Studio Background Theme</label>
            <select
              value={backgroundTheme}
              onChange={(e) => setBackgroundTheme(e.target.value)}
              className="w-full rounded-xl border border-[#8065D8]/20 bg-[#FAF9FF] px-3 py-2.5 text-sm"
            >
              <option value="lavender">Soft Lavender</option>
              <option value="light">Clean White</option>
              <option value="dark">High Contrast Dark</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Default Camera Angle</label>
            <select
              value={cameraAngle}
              onChange={(e) => setCameraAngle(e.target.value)}
              className="w-full rounded-xl border border-[#8065D8]/20 bg-[#FAF9FF] px-3 py-2.5 text-sm"
            >
              <option value="front">Front View</option>
              <option value="side">Side Profile</option>
              <option value="closeup">Upper Body Close-up</option>
            </select>
          </div>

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
