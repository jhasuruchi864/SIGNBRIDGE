"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BookOpen, Clock, Compass, Play, Settings, Sparkles, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ProgressSummary {
  total_sessions: number;
  completed_sessions: number;
  total_attempts: number;
  successful_attempts: number;
  unique_signs_practiced: number;
  total_duration_seconds: number;
}

interface Recommendation {
  sign_id: string;
  english_word: string;
  hindi_word: string | null;
  category: string;
  movement_type: string;
  reason: string;
}

export default function ISLPracticeDashboardPage() {
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [prog, recs] = await Promise.all([
          apiFetch<ProgressSummary>("/api/isl-practice/progress"),
          apiFetch<Recommendation[]>("/api/isl-practice/recommendations"),
        ]);
        setProgress(prog);
        setRecommendations(recs);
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
            <h1 className="text-2xl sm:text-3xl font-bold">Smart ISL Practice & AI Feedback</h1>
            <p className="text-sm text-[#74738A] mt-1">
              Practice verified Indian Sign Language with 3D avatar demonstrations and local webcam hand tracking.
            </p>
          </div>
          <Link
            href="/dashboard/isl-practice/session"
            className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6d52c7] transition"
          >
            <Play className="h-4 w-4" />
            Start Practice Session
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-4">
            <p className="text-xs text-[#74738A]">Total Sessions</p>
            <p className="text-2xl font-bold mt-1">{loading ? "—" : progress?.total_sessions ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-4">
            <p className="text-xs text-[#74738A]">Completed</p>
            <p className="text-2xl font-bold mt-1">{loading ? "—" : progress?.completed_sessions ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-4">
            <p className="text-xs text-[#74738A]">Signs Practiced</p>
            <p className="text-2xl font-bold mt-1">{loading ? "—" : progress?.unique_signs_practiced ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-4">
            <p className="text-xs text-[#74738A]">Practice Time</p>
            <p className="text-2xl font-bold mt-1">
              {loading ? "—" : `${Math.round((progress?.total_duration_seconds ?? 0) / 60)} min`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link href="/dashboard/isl-practice/lessons" className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 hover:border-[#8065D8] transition flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#8065D8]" />
            <span className="text-sm font-medium">Practice Paths</span>
          </Link>
          <Link href="/dashboard/isl-practice/progress" className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 hover:border-[#8065D8] transition flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-[#8065D8]" />
            <span className="text-sm font-medium">Progress & Badges</span>
          </Link>
          <Link href="/dashboard/isl-practice/history" className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 hover:border-[#8065D8] transition flex items-center gap-3">
            <Clock className="h-5 w-5 text-[#8065D8]" />
            <span className="text-sm font-medium">Practice History</span>
          </Link>
          <Link href="/dashboard/isl-practice/settings" className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 hover:border-[#8065D8] transition flex items-center gap-3">
            <Settings className="h-5 w-5 text-[#8065D8]" />
            <span className="text-sm font-medium">Goals & Settings</span>
          </Link>
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#8065D8]" />
            Recommended Practice
          </h2>
          {loading ? (
            <div className="h-32 rounded-2xl bg-white animate-pulse" />
          ) : recommendations.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-8 text-center text-[#74738A]">
              No practice signs available yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recommendations.map((rec) => (
                <div key={rec.sign_id} className="rounded-2xl bg-white border border-[#8065D8]/15 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="rounded-full bg-[#F3F0FF] px-2.5 py-0.5 font-medium text-[#8065D8] capitalize">
                        {rec.category}
                      </span>
                      <span className="text-[#74738A] capitalize">{rec.movement_type}</span>
                    </div>
                    <h3 className="text-lg font-semibold flex items-center gap-1.5">
                      {rec.english_word}
                      {rec.hindi_word && <span className="text-sm font-normal text-[#74738A]">({rec.hindi_word})</span>}
                    </h3>
                    <p className="text-xs text-[#74738A] mt-1 flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-[#8065D8]" />
                      {rec.reason}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/isl-practice/session?sign=${rec.sign_id}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F3F0FF] px-4 py-2 text-sm font-medium text-[#8065D8] hover:bg-[#8065D8] hover:text-white transition"
                  >
                    <Award className="h-4 w-4" />
                    Practice Sign
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
