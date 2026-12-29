"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  History,
  PlusCircle,
  Settings,
  UserCheck,
  Video,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface MeetingItem {
  id: string;
  title: string;
  communication_mode: string;
  status: string;
  created_at: string;
}

interface InterpreterItem {
  user_id: string;
  name: string;
  preferred_language: string;
}

export default function LiveCommunicationPage() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [interpreters, setInterpreters] = useState<InterpreterItem[]>([]);
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState("video-captions");
  const [joinId, setJoinId] = useState("");
  const [joinToken, setJoinToken] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<MeetingItem[]>("/api/video-meetings"),
      apiFetch<InterpreterItem[]>("/api/interpreters/available"),
    ] as const)
      .then(([m, i]) => {
        setMeetings(m);
        setInterpreters(i);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const startNewCall = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = await apiFetch<MeetingItem>("/api/video-meetings", {
      method: "POST",
      body: JSON.stringify({
        title: title.trim(),
        communication_mode: mode,
      }),
    });
    router.push(`/dashboard/live-communication/room/${created.id}`);
  };

  const joinExisting = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await apiFetch(`/api/video-meetings/${joinId.trim()}/join`, {
        method: "POST",
        body: JSON.stringify({ invitation_token: joinToken.trim() || null }),
      });
      router.push(`/dashboard/live-communication/room/${joinId.trim()}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to join meeting.");
    }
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
            <h1 className="text-lg font-bold sm:text-xl">Live Video Communication</h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/live-communication/history"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <History className="h-3.5 w-3.5 text-primary" />
              <span>Call History</span>
            </Link>
            <Link
              href="/dashboard/live-communication/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <Settings className="h-3.5 w-3.5 text-primary" />
              <span>Settings</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {errorMsg && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Start New Video Call */}
          <form
            onSubmit={startNewCall}
            className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2">
              <Video className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold">Start New Video Call</h2>
            </div>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting title (e.g., Team Standup)"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
            />
            <select
              aria-label="Communication Mode"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
            >
              <option value="video-captions">Mode A: Video + Live Captions</option>
              <option value="video-text">Mode B: Video + Text (No Mic)</option>
              <option value="interpreter-assisted">Mode C: Interpreter Assisted</option>
              <option value="audio-transcription">Mode D: Audio + Transcription</option>
              <option value="text-only">Mode E: Text Only</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Start Meeting</span>
            </button>
          </form>

          {/* Join Existing Meeting */}
          <form
            onSubmit={joinExisting}
            className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-bold">Join Existing Meeting</h2>
            <input
              type="text"
              required
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              placeholder="Meeting ID"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              value={joinToken}
              onChange={(e) => setJoinToken(e.target.value)}
              placeholder="Invitation Token (if not host)"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary/10"
            >
              Join Room
            </button>
          </form>
        </div>

        {/* Recent Meetings & Verified Interpreters */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold">Your Meetings</h2>
            </div>
            {meetings.length === 0 ? (
              <p className="text-sm text-muted-foreground">No meetings yet.</p>
            ) : (
              <ul className="space-y-2">
                {meetings.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between rounded-2xl bg-background p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold">{m.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.communication_mode} &bull; {m.status}
                      </p>
                    </div>
                    <Link
                      href={`/dashboard/live-communication/room/${m.id}`}
                      className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                    >
                      Enter
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold">Verified Interpreters</h2>
            </div>
            {interpreters.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No verified interpreters currently listed.
              </p>
            ) : (
              <ul className="space-y-2">
                {interpreters.map((i) => (
                  <li key={i.user_id} className="rounded-2xl bg-background p-3 text-sm">
                    <p className="font-semibold">{i.name}</p>
                    <p className="text-xs text-muted-foreground">{i.preferred_language}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
