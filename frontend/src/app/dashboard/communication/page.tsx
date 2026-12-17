"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  History,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  Save,
  Shield,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  getBrowserSpeechCapabilities,
  getSpeechRecognitionConstructor,
  SUPPORTED_LANGUAGES,
  type SpeechRecognitionInstance,
} from "@/lib/speech";

interface SavedSession {
  id: string;
  session_type: "speech-to-text" | "text-to-speech";
  language: string;
  transcript: string;
  duration: number;
  created_at: string;
}

interface ConversationMessage {
  id: string;
  sender: "hearing" | "deaf";
  text: string;
  timestamp: string;
}

export default function SmartCommunicationPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"stt" | "tts">("stt");
  const [language, setLanguage] = useState("en-IN");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Browser capabilities
  const [capabilities] = useState(() => getBrowserSpeechCapabilities());

  // Speech-to-Text state
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [duration, setDuration] = useState(0);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Text-to-Speech state
  const [ttsText, setTtsText] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Two-way conversation flow
  const [messages, setMessages] = useState<ConversationMessage[]>([]);

  // Saved history
  const [history, setHistory] = useState<SavedSession[]>([]);
  const [savingSession, setSavingSession] = useState(false);

  const loadHistory = useCallback(async () => {
    try {
      const res = await apiFetch<{ items: SavedSession[] }>(
        "/api/communication/sessions?limit=15&offset=0"
      );
      setHistory(res.items);
    } catch {
      router.push("/login");
    }
  }, [router]);

  useEffect(() => {
    apiFetch<{ items: SavedSession[] }>(
      "/api/communication/sessions?limit=15&offset=0"
    )
      .then((res) => setHistory(res.items))
      .catch(() => router.push("/login"));

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const loadVoices = () => {
        const available = window.speechSynthesis.getVoices();
        setVoices(available);
        if (available.length > 0 && !selectedVoiceURI) {
          setSelectedVoiceURI(available[0].voiceURI);
        }
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recognitionRef.current?.stop();
    };
  }, [loadHistory, selectedVoiceURI]);

  // Speech-to-Text handlers
  const startListening = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setErrorMsg(
        "Speech recognition is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErrorMsg(
        "Microphone permission was denied. Please allow microphone access in your browser settings."
      );
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalChunk += text + " ";
        } else {
          interimChunk += text;
        }
      }
      if (finalChunk) {
        setTranscript((prev) => (prev + finalChunk).trimStart());
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            sender: "hearing",
            text: finalChunk.trim(),
            timestamp: new Date().toLocaleTimeString(),
          },
        ]);
      }
      setInterimText(interimChunk);
    };

    recognition.onerror = (event) => {
      setErrorMsg(`Speech recognition error: ${event.error}`);
      stopListening();
    };

    recognition.onend = () => {
      setIsListening(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
    setDuration(0);
    timerRef.current = setInterval(() => {
      setDuration((d) => d + 1);
    }, 1000);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimText("");
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const copyText = async (text: string) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setStatusMsg("Copied to clipboard.");
  };

  const downloadTranscript = () => {
    if (!transcript.trim()) return;
    const blob = new Blob([transcript], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `signbridge-transcript-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Text-to-Speech handlers
  const handleSpeak = () => {
    setErrorMsg(null);
    if (!capabilities.speechSynthesisSupported) {
      setErrorMsg("Text-to-speech is not supported in this browser.");
      return;
    }
    if (!ttsText.trim()) {
      setErrorMsg("Please enter some text to speak.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(ttsText);
    utterance.lang = language;
    utterance.rate = rate;
    utterance.pitch = pitch;
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (chosen) utterance.voice = chosen;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: "deaf",
          text: ttsText.trim(),
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      setErrorMsg("Speech synthesis failed. Try another voice or language.");
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePauseResume = () => {
    if (!capabilities.speechSynthesisSupported) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const handleStopSpeech = () => {
    if (!capabilities.speechSynthesisSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  // Save session explicitly
  const handleSaveSession = async (type: "speech-to-text" | "text-to-speech") => {
    const content = type === "speech-to-text" ? transcript.trim() : ttsText.trim();
    if (!content) {
      setErrorMsg("Nothing to save yet.");
      return;
    }
    setSavingSession(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiFetch("/api/communication/sessions", {
        method: "POST",
        body: JSON.stringify({
          session_type: type,
          language,
          transcript: content,
          duration: type === "speech-to-text" ? duration : 0,
        }),
      });
      setStatusMsg("Session saved to your private history.");
      await loadHistory();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save session.");
    } finally {
      setSavingSession(false);
    }
  };

  const handleDeleteSession = async (id: string) => {
    await apiFetch(`/api/communication/sessions/${id}`, { method: "DELETE" });
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = async () => {
    await apiFetch("/api/communication/sessions", { method: "DELETE" });
    setHistory([]);
    setStatusMsg("All saved communication history cleared.");
  };

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <h1 className="text-lg font-bold sm:text-xl">Smart Communication</h1>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="comm-language" className="sr-only">
              Communication Language
            </label>
            <select
              id="comm-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Mode Selector */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "stt"}
            onClick={() => setMode("stt")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
              mode === "stt"
                ? "border-primary bg-primary/10 text-primary shadow-sm"
                : "border-border bg-card text-foreground hover:border-primary/40"
            }`}
          >
            <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">Mode A: Speech to Text</p>
              <p className="text-xs text-muted-foreground">
                Hearing person speaks &rarr; Live text on screen
              </p>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "tts"}
            onClick={() => setMode("tts")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
              mode === "tts"
                ? "border-primary bg-primary/10 text-primary shadow-sm"
                : "border-border bg-card text-foreground hover:border-primary/40"
            }`}
          >
            <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">Mode B: Text to Speech</p>
              <p className="text-xs text-muted-foreground">
                Deaf person types &rarr; Spoken audio output
              </p>
            </div>
          </button>
        </div>

        {/* Active Mode Panel */}
        {mode === "stt" ? (
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {!isListening ? (
                  <button
                    type="button"
                    onClick={startListening}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>Start Listening</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopListening}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-red-700"
                  >
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                    <span>Stop Listening</span>
                  </button>
                )}

                <span className="text-xs font-medium text-muted-foreground">
                  {isListening ? `Listening... (${duration}s)` : "Microphone idle"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText(transcript)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-primary/5"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={downloadTranscript}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-primary/5"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download TXT</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTranscript("");
                    setInterimText("");
                    setDuration(0);
                  }}
                  className="rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-primary/5"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={savingSession}
                  onClick={() => handleSaveSession("speech-to-text")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary hover:bg-primary/20"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Session</span>
                </button>
              </div>
            </div>

            {!capabilities.speechRecognitionSupported && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                Browser Speech Recognition is unavailable in this browser. Use Chrome or Edge for live microphone transcription.
              </p>
            )}

            <div
              aria-live="polite"
              className="min-h-[160px] rounded-2xl border border-border bg-background p-4 text-lg leading-relaxed"
            >
              {transcript || interimText ? (
                <>
                  <span>{transcript}</span>{" "}
                  <span className="text-muted-foreground italic">{interimText}</span>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">
                  Live transcription will appear here when you start listening...
                </span>
              )}
            </div>
          </section>
        ) : (
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div>
              <label htmlFor="tts-input" className="block text-sm font-semibold">
                Type your message
              </label>
              <textarea
                id="tts-input"
                rows={4}
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value)}
                placeholder="Type what you want to say out loud..."
                className="mt-2 w-full rounded-2xl border border-border bg-background p-4 text-base text-foreground"
              />
              <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                <span>{ttsText.length} characters</span>
                <button
                  type="button"
                  onClick={() => setTtsText("")}
                  className="hover:text-foreground"
                >
                  Clear text
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="tts-voice" className="block text-xs font-medium">
                  Voice
                </label>
                <select
                  id="tts-voice"
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
                >
                  {voices.length === 0 ? (
                    <option value="">Default Browser Voice</option>
                  ) : (
                    voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="tts-rate" className="block text-xs font-medium">
                  Speed: {rate}x
                </label>
                <input
                  id="tts-rate"
                  type="range"
                  min="0.5"
                  max="1.8"
                  step="0.1"
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="mt-2 w-full accent-primary"
                />
              </div>

              <div>
                <label htmlFor="tts-pitch" className="block text-xs font-medium">
                  Pitch: {pitch}
                </label>
                <input
                  id="tts-pitch"
                  type="range"
                  min="0.5"
                  max="1.8"
                  step="0.1"
                  value={pitch}
                  onChange={(e) => setPitch(Number(e.target.value))}
                  className="mt-2 w-full accent-primary"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSpeak}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Speak</span>
                </button>
                {isSpeaking && (
                  <>
                    <button
                      type="button"
                      onClick={handlePauseResume}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-medium"
                    >
                      {isPaused ? (
                        <Play className="h-4 w-4" />
                      ) : (
                        <Pause className="h-4 w-4" />
                      )}
                      <span>{isPaused ? "Resume" : "Pause"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleStopSpeech}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-red-600"
                    >
                      <Square className="h-4 w-4" />
                      <span>Stop</span>
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={savingSession}
                onClick={() => handleSaveSession("text-to-speech")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary/10 px-4 py-2.5 text-xs font-semibold text-primary hover:bg-primary/20"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Session</span>
              </button>
            </div>
          </section>
        )}

        {/* Two-Way Conversation Flow & History */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-base font-bold">Two-Way Conversation View</h2>
            </div>

            {messages.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Spoken and typed messages from this session will appear here.
              </p>
            ) : (
              <ul className="space-y-3 max-h-72 overflow-y-auto">
                {messages.map((m) => (
                  <li
                    key={m.id}
                    className={`rounded-2xl p-3.5 text-sm ${
                      m.sender === "hearing"
                        ? "bg-background border border-border"
                        : "bg-primary/10 border border-primary/20"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span className="font-semibold text-foreground">
                        {m.sender === "hearing" ? "Spoken (Hearing)" : "Typed (TTS)"}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(m.text)}
                        className="hover:text-primary"
                      >
                        Copy
                      </button>
                    </div>
                    <p>{m.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" aria-hidden="true" />
                <h2 className="text-base font-bold">Saved History</h2>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            <p className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Shield className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>
                Conversations are only saved when you click Save Session.
              </span>
            </p>

            {history.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No saved communication sessions yet.
              </p>
            ) : (
              <ul className="space-y-2.5 max-h-72 overflow-y-auto">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-border bg-background p-3.5 text-sm"
                  >
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-semibold text-primary">
                        {item.session_type} &bull; {item.language}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyText(item.transcript)}
                          className="hover:text-primary"
                        >
                          Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(item.id)}
                          aria-label="Delete session"
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 line-clamp-2 text-foreground">{item.transcript}</p>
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
