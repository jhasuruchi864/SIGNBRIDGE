"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mic, MicOff, ShieldCheck, Volume2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function SoundAlertsLivePage() {
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const [monitoring, setMonitoring] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [rmsLevel, setRmsLevel] = useState(0);
  const [modelStatusMsg, setModelStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close();
    };
  }, []);

  async function startMonitoring() {
    setMicError(null);
    setModelStatusMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateMeter = () => {
        analyser.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = (dataArray[i] - 128) / 128;
          sum += v * v;
        }
        setRmsLevel(Math.min(1, Math.sqrt(sum / dataArray.length) * 3));
        rafRef.current = requestAnimationFrame(updateMeter);
      };
      updateMeter();

      const sess = await apiFetch<{ id: string }>("/api/sound-alerts/monitoring/start", {
        method: "POST",
        body: JSON.stringify({ device_label: "Browser Microphone" }),
      });
      setSessionId(sess.id);
      setMonitoring(true);

      const status = await apiFetch<{ message: string }>("/api/sound-alerts/model-status");
      setModelStatusMsg(status.message);
    } catch {
      setMicError("Microphone permission denied or no microphone available.");
    }
  }

  async function stopMonitoring() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    await audioCtxRef.current?.close();
    audioCtxRef.current = null;
    setMonitoring(false);
    setRmsLevel(0);

    if (sessionId) {
      await apiFetch(`/api/sound-alerts/monitoring/${sessionId}/stop`, {
        method: "POST",
        body: JSON.stringify({ duration_seconds: 10 }),
      });
      setSessionId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/sound-alerts"
              className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
            >
              <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
              Back
            </Link>
            <div>
              <h1 className="text-2xl font-bold">Live Sound Monitoring</h1>
              <p className="text-sm text-[#74738A]">Microphone activates only when you start monitoring</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#74738A]">
            <ShieldCheck className="h-4 w-4 text-[#8065D8]" />
            Raw audio is never stored
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`h-3 w-3 rounded-full ${monitoring ? "bg-green-500 animate-pulse" : "bg-gray-300"}`} />
              <span className="font-semibold text-sm">{monitoring ? "Microphone Active" : "Monitoring Stopped"}</span>
            </div>
            {!monitoring ? (
              <button
                onClick={startMonitoring}
                className="inline-flex items-center gap-2 rounded-xl bg-[#8065D8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#6d52c7]"
              >
                <Mic className="h-4 w-4" />
                Start Monitoring
              </button>
            ) : (
              <button
                onClick={stopMonitoring}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700"
              >
                <MicOff className="h-4 w-4" />
                Stop Monitoring
              </button>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#74738A]">
              <span className="inline-flex items-center gap-1">
                <Volume2 className="h-3.5 w-3.5 text-[#8065D8]" />
                Sound Activity Level
              </span>
              <span>{Math.round(rmsLevel * 100)}%</span>
            </div>
            <div className="h-3 w-full rounded-full bg-[#F3F0FF] overflow-hidden">
              <div
                className="h-full bg-[#8065D8] transition-all duration-75"
                style={{ width: `${Math.round(rmsLevel * 100)}%` }}
              />
            </div>
          </div>

          {micError && <p className="text-sm text-red-600 font-medium">{micError}</p>}
          {modelStatusMsg && (
            <div className="rounded-xl bg-[#F3F0FF] p-3 text-sm text-[#242337]">
              <strong>Classification Status:</strong> {modelStatusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
