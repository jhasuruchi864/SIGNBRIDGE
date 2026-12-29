"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function TranslatorSettingsPage() {
  const router = useRouter();
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("hi");
  const [saveDefault, setSaveDefault] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch<{
      default_source_language: string;
      default_target_language: string;
      save_history_by_default: boolean;
    }>("/api/translator/preferences")
      .then((p) => {
        setSourceLang(p.default_source_language);
        setTargetLang(p.default_target_language);
        setSaveDefault(p.save_history_by_default);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/translator/preferences", {
      method: "PATCH",
      body: JSON.stringify({
        default_source_language: sourceLang,
        default_target_language: targetLang,
        save_history_by_default: saveDefault,
      }),
    });
    setSaved(true);
  };

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          <Link href="/dashboard/translator" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
          <h1 className="text-lg font-bold">Translator Settings</h1>
        </div>
      </header>
      <main className="mx-auto max-w-4xl p-6">
        <form onSubmit={handleSave} className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          {saved && (
            <p role="status" className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>Preferences saved!</span>
            </p>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={saveDefault}
              onChange={(e) => setSaveDefault(e.target.checked)}
              className="accent-primary"
            />
            <span>Save translation history by default</span>
          </label>
          <button type="submit" className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
            Save Preferences
          </button>
        </form>
      </main>
    </div>
  );
}
