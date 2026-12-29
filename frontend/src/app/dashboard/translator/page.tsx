"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  Bookmark,
  CheckCircle2,
  Copy,
  History,
  Languages,
  MessageSquare,
  Settings,
  Star,
  Volume2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface LanguageCapability {
  code: string;
  name: string;
  bcp47: string;
  stt_supported: boolean;
  tts_supported: boolean;
  translation_supported: boolean;
}

export default function TranslatorPage() {
  const router = useRouter();
  const [languages, setLanguages] = useState<LanguageCapability[]>([]);
  const [providerConfigured, setProviderConfigured] = useState(false);
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("hi");
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [saveHistory, setSaveHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ provider_configured: boolean; languages: LanguageCapability[] }>(
      "/api/translator/languages"
    )
      .then((res) => {
        setProviderConfigured(res.provider_configured);
        setLanguages(res.languages);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ translated_text: string }>("/api/translator/text", {
        method: "POST",
        body: JSON.stringify({
          text: sourceText,
          source_language: sourceLang,
          target_language: targetLang,
          save_to_history: saveHistory,
        }),
      });
      setTranslatedText(res.translated_text);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Translation failed.");
      setTranslatedText("");
    } finally {
      setLoading(false);
    }
  };

  const swapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const speakTranslated = () => {
    if (!translatedText || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    const targetObj = languages.find((l) => l.code === targetLang);
    const u = new SpeechSynthesisUtterance(translatedText);
    u.lang = targetObj?.bcp47 ?? "hi-IN";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };

  const saveFavorite = async () => {
    if (!sourceText.trim() || !translatedText.trim()) return;
    await apiFetch("/api/translator/favorites", {
      method: "POST",
      body: JSON.stringify({
        source_language: sourceLang,
        target_language: targetLang,
        source_text: sourceText,
        translated_text: translatedText,
      }),
    });
    setStatusMsg("Saved to Favorites!");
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
            <h1 className="text-lg font-bold sm:text-xl">AI Multilingual Translator</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/translator/conversation"
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <MessageSquare className="h-3.5 w-3.5 text-primary" />
              <span>Conversation</span>
            </Link>
            <Link
              href="/dashboard/translator/history"
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <History className="h-3.5 w-3.5 text-primary" />
              <span>History</span>
            </Link>
            <Link
              href="/dashboard/translator/favorites"
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <Star className="h-3.5 w-3.5 text-primary" />
              <span>Favorites</span>
            </Link>
            <Link
              href="/dashboard/translator/settings"
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
            >
              <Settings className="h-3.5 w-3.5 text-primary" />
              <span>Settings</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {!providerConfigured && (
          <div
            role="status"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
          >
            <strong>Provider Notice:</strong> No external translation provider is configured in{" "}
            <code>backend/.env</code> (<code>TRANSLATION_PROVIDER</code> /{" "}
            <code>TRANSLATION_API_URL</code>). SignBridge will not return fake translations.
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

        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Source Language"
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={swapLanguages}
              aria-label="Swap languages"
              className="rounded-xl border border-border p-2 hover:bg-primary/5"
            >
              <ArrowLeftRight className="h-4 w-4 text-primary" />
            </button>

            <select
              aria-label="Target Language"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>

            <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={saveHistory}
                onChange={(e) => setSaveHistory(e.target.checked)}
                className="accent-primary"
              />
              <span>Save to history</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <textarea
                rows={5}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Enter text to translate..."
                className="w-full rounded-2xl border border-border bg-background p-4 text-base"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {sourceText.length} characters
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-background p-4 flex flex-col justify-between min-h-[150px]">
              <p className="text-base">
                {translatedText || (
                  <span className="text-sm text-muted-foreground">
                    Translation output will appear here...
                  </span>
                )}
              </p>
              {translatedText && (
                <div className="flex gap-2 pt-3">
                  <button
                    type="button"
                    onClick={speakTranslated}
                    className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Speak</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(translatedText)}
                    className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={saveFavorite}
                    className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>Favorite</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleTranslate}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            <Languages className="h-4 w-4" />
            <span>{loading ? "Translating..." : "Translate"}</span>
          </button>
        </section>
      </main>
    </div>
  );
}
