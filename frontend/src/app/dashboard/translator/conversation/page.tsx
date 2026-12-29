"use client";

import Link from "next/link";
import { ArrowLeft, MessageSquare } from "lucide-react";

export default function TranslatorConversationPage() {
  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <Link
            href="/dashboard/translator"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
          <h1 className="text-lg font-bold">Multilingual Conversation Mode</h1>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <h2 className="font-bold">Two-Person Multilingual Workspace</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Use the main Translator or Live Video Communication room with a configured translation provider to translate turns between participants.
          </p>
        </div>
      </main>
    </div>
  );
}
