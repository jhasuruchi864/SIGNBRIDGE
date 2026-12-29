"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera, CameraOff, CheckCircle2, RotateCcw } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface SignItem {
  id: number;
  word: string;
  category: string;
  description: string;
}

export default function ISLAvatarPracticePage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [signs, setSigns] = useState<SignItem[]>([]);
  const [selectedSignId, setSelectedSignId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const data = await apiFetch<SignItem[]>("/api/isl-avatar/signs");
      setSigns(data);
      if (data.length > 0) setSelectedSignId(data[0].id);
    }
    load();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function startCamera() {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError("Camera permission denied or no camera available.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }

  async function logPractice() {
    if (!selectedSignId) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await apiFetch("/api/isl-avatar/practice", {
        method: "POST",
        body: JSON.stringify({ sign_id: selectedSignId, duration_seconds: 30 }),
      });
      setSavedMsg("Practice session recorded!");
    } finally {
      setSaving(false);
    }
  }

  const currentSign = signs.find((s) => s.id === selectedSignId);

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/isl-avatar"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back to Studio
          </Link>
          <div>
            <h1 className="text-2xl font-bold">ISL Practice Mode</h1>
            <p className="text-sm text-[#74738A]">Compare your signing with the 3D ISL reference</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-5 space-y-4">
            <h2 className="font-semibold text-lg">Your Camera Mirror</h2>
            <div className="aspect-video rounded-xl bg-[#242337] overflow-hidden flex items-center justify-center relative">
              <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`} />
              {!cameraActive && (
                <p className="text-sm text-white/70 px-4 text-center">
                  {cameraError || "Click Start Camera to practice your ISL signs."}
                </p>
              )}
            </div>
            <div className="flex gap-3">
              {!cameraActive ? (
                <button
                  onClick={startCamera}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-4 py-2 text-sm font-medium text-white hover:bg-[#6d52c7]"
                >
                  <Camera className="h-4 w-4" />
                  Start Camera
                </button>
              ) : (
                <button
                  onClick={stopCamera}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  <CameraOff className="h-4 w-4" />
                  Stop Camera
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-5 space-y-4">
            <h2 className="font-semibold text-lg">Target ISL Sign</h2>
            <select
              value={selectedSignId ?? ""}
              onChange={(e) => setSelectedSignId(Number(e.target.value))}
              className="w-full rounded-xl border border-[#8065D8]/20 bg-[#FAF9FF] px-3 py-2.5 text-sm"
            >
              {signs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.word} ({s.category})
                </option>
              ))}
            </select>

            {currentSign && (
              <div className="rounded-xl bg-[#F3F0FF] p-4 space-y-2">
                <p className="font-semibold text-[#8065D8]">{currentSign.word}</p>
                <p className="text-sm text-[#242337]">{currentSign.description}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={logPractice}
                disabled={saving || !selectedSignId}
                className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-4 py-2 text-sm font-medium text-white hover:bg-[#6d52c7] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving ? "Saving..." : "Mark Practiced"}
              </button>
              <Link
                href={selectedSignId ? `/dashboard/isl-avatar?sign=${selectedSignId}` : "/dashboard/isl-avatar"}
                className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 px-4 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
              >
                <RotateCcw className="h-4 w-4 text-[#8065D8]" />
                Watch 3D Demo
              </Link>
            </div>
            {savedMsg && <p className="text-sm text-green-600 font-medium">{savedMsg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
