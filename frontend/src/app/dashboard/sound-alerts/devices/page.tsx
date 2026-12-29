"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mic, XCircle } from "lucide-react";

export default function SoundAlertsDevicesPage() {
  const [hasAudioContext, setHasAudioContext] = useState(false);
  const [hasVibration, setHasVibration] = useState(false);
  const [hasNotifications, setHasNotifications] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasAudioContext(typeof window !== "undefined" && ("AudioContext" in window || "webkitAudioContext" in window));
    setHasVibration(typeof navigator !== "undefined" && "vibrate" in navigator);
    setHasNotifications(typeof window !== "undefined" && "Notification" in window);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9FF] p-4 sm:p-6 lg:p-8 text-[#242337]">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/sound-alerts"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8065D8]/20 bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F0FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#8065D8]" />
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Audio Devices & Browser Support</h1>
            <p className="text-sm text-[#74738A]">Hardware and browser API availability on this device</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#8065D8]/15 p-6 space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-medium">
              <Mic className="h-4 w-4 text-[#8065D8]" />
              Web Audio API
            </span>
            {hasAudioContext ? (
              <span className="inline-flex items-center gap-1 text-green-600 font-medium">
                <CheckCircle2 className="h-4 w-4" /> Supported
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-red-600 font-medium">
                <XCircle className="h-4 w-4" /> Unavailable
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Device Vibration API</span>
            {hasVibration ? (
              <span className="inline-flex items-center gap-1 text-green-600 font-medium">
                <CheckCircle2 className="h-4 w-4" /> Supported
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#74738A]">Not supported on this browser</span>
            )}
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Browser Push Notifications</span>
            {hasNotifications ? (
              <span className="inline-flex items-center gap-1 text-green-600 font-medium">
                <CheckCircle2 className="h-4 w-4" /> Supported
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#74738A]">Unavailable</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
