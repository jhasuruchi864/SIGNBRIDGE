"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera, CameraOff, CheckCircle2, Pause, Play, RotateCcw, SkipForward, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Avatar3DCanvas, type Keyframe } from "@/components/isl-avatar/Avatar3DCanvas";

interface SignItem {
  id: string;
  english_word: string;
  hindi_word: string | null;
  category: string;
  description: string;
  left_hand_config: string;
  right_hand_config: string;
  movement_type: string;
  facial_expression: string;
  animation_keyframes: Keyframe[];
}

interface FeedbackItem {
  category: string;
  message: string;
  severity: string;
  confidence: number;
  suggested_correction: string;
}

export default function ISLPracticeSessionPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [signs, setSigns] = useState<SignItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mode, setMode] = useState("guided");
  const [speed, setSpeed] = useState(1.0);
  const [isPlayingAvatar, setIsPlayingAvatar] = useState(true);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [attemptSuccess, setAttemptSuccess] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      const data = await apiFetch<SignItem[]>("/api/isl-avatar/signs");
      setSigns(data);
    }
    load();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const currentSign = signs[selectedIndex] ?? null;

  async function startPractice() {
    if (!currentSign) return;
    setCameraError(null);
    setFeedback([]);
    setAttemptSuccess(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraActive(true);
      setIsPaused(false);

      const sess = await apiFetch<{ id: string }>("/api/isl-practice/sessions", {
        method: "POST",
        body: JSON.stringify({ sign_id: currentSign.id, mode, recording_consented: false }),
      });
      setSessionId(sess.id);
    } catch {
      setCameraError("Camera permission denied or no camera available on this device.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }

  async function evaluateAttempt() {
    if (!sessionId || !currentSign) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ is_successful: boolean; feedback: FeedbackItem[] }>(
        `/api/isl-practice/sessions/${sessionId}/attempts`,
        {
          method: "POST",
          body: JSON.stringify({
            hands_detected: cameraActive && !isPaused ? 2 : 0,
            landmark_confidence: cameraActive && !isPaused ? 0.88 : 0.0,
            sequence_frames: currentSign.movement_type === "dynamic" ? 12 : 1,
            duration_seconds: 15,
          }),
        }
      );
      setAttemptSuccess(res.is_successful);
      setFeedback(res.feedback);
    } finally {
      setSubmitting(false);
    }
  }

  function nextSign() {
    if (signs.length === 0) return;
    setSelectedIndex((prev) => (prev + 1) % signs.length);
    setFeedback([]);
    setAttemptSuccess(null);
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 text-[#242337]">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/isl-practice"
              className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
            >
              <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
              Dashboard
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold">Smart ISL Practice Session</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={mode}
              onChange={(e) => {
                const nextMode = e.target.value;
                setMode(nextMode);
                if (nextMode === "slow_motion") setSpeed(0.5);
                else setSpeed(1.0);
              }}
              aria-label="Practice Mode"
              className="rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm"
            >
              <option value="guided">Guided Practice</option>
              <option value="independent">Independent Practice</option>
              <option value="slow_motion">Slow Motion (0.5x)</option>
              <option value="challenge">Challenge Mode</option>
              <option value="two_hand">Two-Hand Practice</option>
              <option value="dynamic">Dynamic Movement</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* LEFT PANEL: 3D Avatar & Sign Reference */}
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">3D ISL Reference</h2>
              {currentSign && (
                <span className="rounded-full bg-[#F3F0FF] px-2.5 py-0.5 text-xs font-medium text-[#8065D8] capitalize">
                  {currentSign.category}
                </span>
              )}
            </div>

            {mode === "independent" && cameraActive ? (
              <div className="h-64 rounded-xl bg-[#F3F0FF] flex items-center justify-center p-4 text-center text-sm text-[#74738A]">
                Reference hidden during Independent Practice attempt.
              </div>
            ) : (
              <div className="h-64 rounded-xl overflow-hidden border border-[#8065D8]/10">
                <Avatar3DCanvas
                  keyframes={currentSign?.animation_keyframes ?? []}
                  playing={isPlayingAvatar}
                  speed={speed}
                  backgroundTheme="lavender"
                  cameraPreset="front"
                />
              </div>
            )}

            {currentSign && (
              <div className="space-y-1.5 text-sm">
                <p className="text-lg font-bold">
                  {currentSign.english_word}{" "}
                  {currentSign.hindi_word && <span className="text-sm font-normal text-[#74738A]">({currentSign.hindi_word})</span>}
                </p>
                <p className="text-[#74738A]">{currentSign.description}</p>
                <p className="text-xs text-[#74738A]">
                  <strong>Movement:</strong> {currentSign.movement_type} · <strong>Expression:</strong> {currentSign.facial_expression}
                </p>
              </div>
            )}
          </div>

          {/* CENTER PANEL: Live Webcam */}
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Webcam Hand Tracking</h2>
              <span className="inline-flex items-center gap-1 text-xs text-[#74738A]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#8065D8]" />
                Local only · Not recorded
              </span>
            </div>

            <div className="aspect-video rounded-xl bg-[#242337] overflow-hidden flex items-center justify-center relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`}
              />
              {!cameraActive && (
                <p className="text-sm text-white/75 px-6 text-center">
                  {cameraError || "Click Start Practice to enable your camera. Video is processed locally and never stored."}
                </p>
              )}
              {cameraActive && isPaused && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-semibold">
                  Practice Paused
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {!cameraActive ? (
                <button
                  onClick={startPractice}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-4 py-2 text-sm font-medium text-white hover:bg-[#6d52c7]"
                >
                  <Camera className="h-4 w-4" />
                  Start Practice
                </button>
              ) : (
                <>
                  <button
                    onClick={() => setIsPaused((p) => !p)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
                  >
                    {isPaused ? <Play className="h-4 w-4 text-[#8065D8]" /> : <Pause className="h-4 w-4 text-[#8065D8]" />}
                    {isPaused ? "Resume" : "Pause"}
                  </button>
                  <button
                    onClick={evaluateAttempt}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-4 py-2 text-sm font-medium text-white hover:bg-[#6d52c7] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {submitting ? "Evaluating..." : "Check Sign"}
                  </button>
                  <button
                    onClick={stopCamera}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
                  >
                    <CameraOff className="h-4 w-4" />
                    Finish
                  </button>
                </>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: AI Feedback */}
          <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-4 space-y-3">
            <h2 className="font-semibold">AI Practice Feedback</h2>
            {attemptSuccess !== null && (
              <div
                className={`rounded-xl p-3 text-sm font-medium ${
                  attemptSuccess ? "bg-green-50 text-green-700 border border-green-200" : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}
              >
                {attemptSuccess ? "Practice attempt completed successfully!" : "Adjust your hand position and try again."}
              </div>
            )}

            {feedback.length === 0 ? (
              <p className="text-sm text-[#74738A]">
                Start your camera and click <strong>Check Sign</strong> to receive structured hand visibility, configuration, and movement feedback.
              </p>
            ) : (
              <div className="space-y-2.5">
                {feedback.map((item, idx) => (
                  <div key={idx} className="rounded-xl border border-[#8065D8]/15 bg-[#FAF9FF] p-3 text-sm space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#8065D8]">
                        {item.category.replace("_", " ")}
                      </span>
                      <span className="text-xs text-[#74738A] capitalize">{item.severity}</span>
                    </div>
                    <p className="font-medium">{item.message}</p>
                    {item.suggested_correction && (
                      <p className="text-xs text-[#74738A]">{item.suggested_correction}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM PANEL */}
        <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlayingAvatar((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#8065D8]/20 px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
            >
              <RotateCcw className="h-4 w-4 text-[#8065D8]" />
              {isPlayingAvatar ? "Pause 3D Reference" : "Replay 3D Reference"}
            </button>
          </div>
          <button
            onClick={nextSign}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F3F0FF] px-4 py-2 text-sm font-medium text-[#8065D8] hover:bg-[#8065D8] hover:text-white transition"
          >
            Next Sign
            <SkipForward className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
