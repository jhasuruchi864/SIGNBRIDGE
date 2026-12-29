"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Camera,
  History,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";
import {
  Avatar3DCanvas,
  type Keyframe,
} from "@/components/isl-avatar/Avatar3DCanvas";
import { apiFetch } from "@/lib/api";

interface SignItem {
  id: string;
  english_word: string;
  hindi_word: string;
  category: string;
  isl_meaning: string;
  description: string;
  left_hand_config: string;
  right_hand_config: string;
  facial_expression: string;
  dataset_source: string;
  verification_status: string;
  animation_keyframes: Keyframe[];
  is_favorite: boolean;
}

export default function ISLAvatarStudioPage() {
  const router = useRouter();
  const [signs, setSigns] = useState<SignItem[]>([]);
  const [selected, setSelected] = useState<SignItem | null>(null);
  const [search, setSearch] = useState("");
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [cameraPreset, setCameraPreset] = useState<"front" | "side" | "hands">("front");
  const [bgTheme, setBgTheme] = useState<"lavender" | "white" | "dark">("lavender");

  useEffect(() => {
    apiFetch<SignItem[]>("/api/isl-avatar/signs")
      .then((list) => {
        setSigns(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const toggleFavorite = async (sign: SignItem) => {
    if (sign.is_favorite) {
      await apiFetch(`/api/isl-avatar/favorites/${sign.id}`, { method: "DELETE" });
    } else {
      await apiFetch("/api/isl-avatar/favorites", {
        method: "POST",
        body: JSON.stringify({ sign_id: sign.id }),
      });
    }
    setSigns((prev) =>
      prev.map((s) => (s.id === sign.id ? { ...s, is_favorite: !s.is_favorite } : s))
    );
    if (selected?.id === sign.id) {
      setSelected({ ...selected, is_favorite: !selected.is_favorite });
    }
  };

  const filtered = signs.filter(
    (s) =>
      s.english_word.toLowerCase().includes(search.toLowerCase()) ||
      s.hindi_word.includes(search) ||
      s.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <h1 className="text-lg font-bold sm:text-xl">3D ISL Avatar Studio</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/isl-avatar/practice"
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <Camera className="h-3.5 w-3.5 text-primary" />
              <span>Practice</span>
            </Link>
            <Link
              href="/dashboard/isl-avatar/favorites"
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <Bookmark className="h-3.5 w-3.5 text-primary" />
              <span>Favorites</span>
            </Link>
            <Link
              href="/dashboard/isl-avatar/history"
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <History className="h-3.5 w-3.5 text-primary" />
              <span>History</span>
            </Link>
            <Link
              href="/dashboard/isl-avatar/settings"
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <Settings className="h-3.5 w-3.5 text-primary" />
              <span>Settings</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Sign Search & List */}
        <aside className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-4 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search English or Hindi ISL signs..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs"
            />
          </div>

          <ul className="space-y-2 max-h-[420px] overflow-y-auto">
            {filtered.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelected(s)}
                  className={`w-full rounded-2xl p-3 text-left transition-colors ${
                    selected?.id === s.id
                      ? "bg-primary/10 text-primary"
                      : "bg-background hover:bg-primary/5"
                  }`}
                >
                  <p className="font-semibold text-sm">
                    {s.english_word} {s.hindi_word ? `(${s.hindi_word})` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">{s.category}</p>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Right: 3D Avatar Viewport & Controls */}
        <section className="space-y-4 lg:col-span-8">
          <div className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-4">
            <Avatar3DCanvas
              keyframes={selected?.animation_keyframes ?? []}
              playing={playing}
              speed={speed}
              cameraPreset={cameraPreset}
              backgroundTheme={bgTheme}
            />

            {/* Playback & Camera Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{playing ? "Pause" : "Play"}</span>
                </button>
                <select
                  aria-label="Playback speed"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="rounded-xl border border-border bg-background px-2.5 py-2 text-xs"
                >
                  {[0.25, 0.5, 0.75, 1, 1.25].map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}x
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(["front", "side", "hands"] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCameraPreset(preset)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium capitalize ${
                      cameraPreset === preset
                        ? "bg-primary/10 text-primary font-semibold"
                        : "border border-border"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCameraPreset("front")}
                  aria-label="Reset camera"
                  className="rounded-xl border border-border p-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <select
                  aria-label="Background theme"
                  value={bgTheme}
                  onChange={(e) =>
                    setBgTheme(e.target.value as "lavender" | "white" | "dark")
                  }
                  className="rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs"
                >
                  <option value="lavender">Lavender</option>
                  <option value="white">White</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
            </div>
          </div>

          {selected && (
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <Sparkles className="h-3 w-3" />
                    <span>{selected.verification_status} &bull; {selected.dataset_source}</span>
                  </span>
                  <h2 className="mt-2 text-xl font-bold">
                    {selected.english_word} ({selected.hindi_word})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => toggleFavorite(selected)}
                  className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold"
                >
                  {selected.is_favorite ? "Saved ★" : "Save ☆"}
                </button>
              </div>
              <p className="text-sm text-muted-foreground">{selected.description}</p>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 pt-1">
                <div className="rounded-xl bg-background p-3">
                  <strong>Left Hand:</strong> {selected.left_hand_config}
                </div>
                <div className="rounded-xl bg-background p-3">
                  <strong>Right Hand:</strong> {selected.right_hand_config}
                </div>
                <div className="rounded-xl bg-background p-3">
                  <strong>Expression:</strong> {selected.facial_expression}
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
