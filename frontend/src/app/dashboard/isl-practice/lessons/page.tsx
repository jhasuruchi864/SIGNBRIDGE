"use client";

import Link from "next/link";
import { ArrowLeft, BookOpen, Play } from "lucide-react";

const PATHS = [
  {
    level: "Beginner",
    topics: ["ISL Alphabet", "Basic Greetings", "Numbers", "Common Everyday Words"],
    description: "Build foundational hand shapes, clarity, and static ISL vocabulary.",
  },
  {
    level: "Intermediate",
    topics: ["Family & Relationships", "Education", "Daily Activities", "Food & Emotions"],
    description: "Practice multi-sign expressions and everyday conversational vocabulary.",
  },
  {
    level: "Advanced",
    topics: ["Two-Handed Signs", "Dynamic Movement Sequences", "Complex Vocabulary"],
    description: "Master temporal movement paths and coordinated two-hand ISL signs.",
  },
];

export default function ISLPracticeLessonsPage() {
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
            <h1 className="text-2xl font-bold">Structured ISL Practice Paths</h1>
            <p className="text-sm text-[#74738A]">Aligned with SignBridge ISL Academy levels</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PATHS.map((path) => (
            <div key={path.level} className="rounded-2xl bg-white border border-[#8065D8]/15 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F0FF] px-3 py-1 text-xs font-semibold text-[#8065D8]">
                  <BookOpen className="h-3.5 w-3.5" />
                  {path.level}
                </div>
                <p className="text-sm text-[#74738A]">{path.description}</p>
                <ul className="space-y-1.5 text-sm">
                  {path.topics.map((t) => (
                    <li key={t} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8065D8]" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/dashboard/isl-practice/session"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8065D8] px-4 py-2 text-sm font-medium text-white hover:bg-[#6d52c7]"
              >
                <Play className="h-4 w-4" />
                Start {path.level}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
