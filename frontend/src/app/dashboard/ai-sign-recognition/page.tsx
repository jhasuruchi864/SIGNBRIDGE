"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Copy,
  History,
  MessageSquare,
  Save,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ModelInfo {
  name: string;
  version: string;
  mode: string;
  classes: string[];
  accuracy: number;
}

interface RecognitionSessionItem {
  id: string;
  mode: string;
  recognized_text: string;
  duration: number;
  model_version: string | null;
  created_at: string;
}

export default function AISignRecognitionPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<"alphabet" | "vocabulary">("alphabet");
  const [threshold, setThreshold] = useState(0.75);
  const [cameraActive, setCameraActive] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [modelsAvailable, setModelsAvailable] = useState(false);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [outputText, setOutputText] = useState("");
  const [history, setHistory] = useState<RecognitionSessionItem[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<{ available: boolean; models: ModelInfo[] }>(
        "/api/sign-recognition/models"
      ),
      apiFetch<RecognitionSessionItem[]>("/api/sign-recognition/history"),
    ])
      .then(([m, h]) => {
        setModelsAvailable(m.available);
        setModels(m.models);
        setHistory(h);
      })
      .catch(() => router.push("/login"));

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [router]);

  const startCamera = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("Camera API is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true,
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);

      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = allDevices.filter((d) => d.kind === "videoinput");
      setDevices(videoInputs);
      if (videoInputs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }
    } catch {
      setErrorMsg(
        "Camera permission denied or camera unavailable. Please allow camera access."
      );
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const handleSaveSession = async () => {
    if (!outputText.trim()) {
      setErrorMsg("No recognized text to save.");
      return;
    }
    setErrorMsg(null);
    const saved = await apiFetch<RecognitionSessionItem>(
      "/api/sign-recognition/sessions",
      {
        method: "POST",
        body: JSON.stringify({
          mode,
          recognized_text: outputText.trim(),
          duration: 0,
          model_version: models[0]?.version ?? null,
        }),
      }
    );
    setHistory((prev) => [saved, ...prev]);
    setStatusMsg("Recognition session saved.");
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/sign-recognition/history/${id}`, { method: "DELETE" });
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAll = async () => {
    await apiFetch("/api/sign-recognition/history", { method: "DELETE" });
    setHistory([]);
    setStatusMsg("Recognition history cleared.");
  };

  const copyOutput = async () => {
    if (!outputText) return;
    await navigator.clipboard.writeText(outputText);
    setStatusMsg("Copied to clipboard.");
  };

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
            <h1 className="text-lg font-bold sm:text-xl">AI ISL Recognition</h1>
          </div>

          <Link
            href="/dashboard/communication"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
          >
            <MessageSquare className="h-3.5 w-3.5 text-primary" />
            <span>Smart Communication</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {!modelsAvailable && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">No trained ISL model loaded yet</p>
              <p className="text-xs mt-0.5">
                Webcam preview is active. To enable live ML predictions, train the PyTorch model in{" "}
                <code>ml/isl_recognition/train.py</code> with a verified ISL dataset and place artifacts in{" "}
                <code>ml/models/</code>.
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Webcam Preview & Controls */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Start Camera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <CameraOff className="h-4 w-4" />
                    <span>Stop Camera</span>
                  </button>
                )}
              </div>

              {devices.length > 1 && (
                <select
                  aria-label="Select Camera"
                  value={selectedDeviceId}
                  onChange={(e) => setSelectedDeviceId(e.target.value)}
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                >
                  {devices.map((d, i) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || `Camera ${i + 1}`}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black/90 flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {!cameraActive && (
                <p className="absolute text-sm text-white/80 px-4 text-center">
                  Click &ldquo;Start Camera&rdquo; to grant webcam permission. Video is processed locally and never recorded.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode("alphabet")}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    mode === "alphabet"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background"
                  }`}
                >
                  Alphabet Recognition
                </button>
                <button
                  type="button"
                  onClick={() => setMode("vocabulary")}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    mode === "vocabulary"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background"
                  }`}
                >
                  Vocabulary Recognition
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium">
                <span>Threshold: {Math.round(threshold * 100)}%</span>
                <input
                  type="range"
                  min="0.5"
                  max="0.95"
                  step="0.05"
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="accent-primary"
                />
              </label>
            </div>
          </section>

          {/* Right: Live Text Output & History */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Recognized Text Output</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={copyOutput}
                    className="inline-flex items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs font-medium"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputText("")}
                    className="rounded-xl border border-border px-2.5 py-1.5 text-xs font-medium"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <textarea
                aria-label="Recognized text output"
                rows={4}
                value={outputText}
                onChange={(e) => setOutputText(e.target.value)}
                placeholder="Recognized ISL signs or manual corrections appear here..."
                className="w-full rounded-2xl border border-border bg-background p-3.5 text-base"
              />

              <button
                type="button"
                onClick={handleSaveSession}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                <Save className="h-4 w-4" />
                <span>Save Session</span>
              </button>
            </section>

            <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-primary" />
                  <h2 className="text-base font-bold">Recognition History</h2>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Only text is saved when you click Save Session.</span>
              </p>

              {history.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  No saved recognition sessions yet.
                </p>
              ) : (
                <ul className="space-y-2 max-h-56 overflow-y-auto">
                  {history.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-2xl border border-border bg-background p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-foreground">
                          {item.recognized_text}
                        </p>
                        <p className="text-muted-foreground">{item.mode}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label="Delete session"
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
