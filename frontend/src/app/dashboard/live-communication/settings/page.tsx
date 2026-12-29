"use client";

import Link from "next/link";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";

export default function LiveCommunicationSettingsPage() {
  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          <Link
            href="/dashboard/live-communication"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
          <h1 className="text-lg font-bold">Live Communication Settings</h1>
        </div>
      </header>
      <main className="mx-auto max-w-4xl p-6">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-primary" />
            <h2 className="font-bold">Accessibility &amp; Caption Preferences</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Your global SignBridge accessibility settings (captions, high contrast, font size, reduced motion) apply automatically during live video calls.
          </p>
          <Link
            href="/dashboard/settings/accessibility"
            className="inline-block rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Configure Global Accessibility Settings
          </Link>
        </div>
      </main>
    </div>
  );
}
