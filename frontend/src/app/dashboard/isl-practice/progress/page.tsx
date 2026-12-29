"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ProgressSummary {
  total_sessions: number;
  completed_sessions: number;
  total_attempts: number;
  successful_attempts: number;
  unique_signs_practiced: number;
  total_duration_seconds: number;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  earned_at: string;
}

export default function ISLPracticeProgressPage() {
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [prog, ach] = await Promise.all([
          apiFetch<ProgressSummary>("/api/isl-practice/progress"),
          apiFetch<Achievement[]>("/api/isl-practice/achievements"),
        ]);
        setProgress(prog);
        setAchievements(ach);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/isl-practice"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Practice Progress & Achievements</h1>
            <p className="text-sm text-[#74738A]">Your recorded practice activity and milestones</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-5">
            <TrendingUp className="h-5 w-5 text-[#8065D8] mb-2" />
            <p className="text-xs text-[#74738A]">Completed Sessions</p>
            <p className="text-2xl font-bold">{loading ? "—" : progress?.completed_sessions ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-5">
            <p className="text-xs text-[#74738A]">Successful Attempts</p>
            <p className="text-2xl font-bold">{loading ? "—" : progress?.successful_attempts ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-5">
            <p className="text-xs text-[#74738A]">Unique Signs Practiced</p>
            <p className="text-2xl font-bold">{loading ? "—" : progress?.unique_signs_practiced ?? 0}</p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Award className="h-5 w-5 text-[#8065D8]" />
            Earned Badges
          </h2>
          {achievements.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-8 text-center text-[#74738A]">
              Complete a practice session to earn your first badge.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {achievements.map((a) => (
                <div key={a.id} className="rounded-2xl bg-white border border-[#8065D8]/15 p-4">
                  <p className="font-semibold text-[#8065D8]">{a.title}</p>
                  <p className="text-sm text-[#74738A] mt-1">{a.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
