"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, LogOut } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { apiFetch } from "@/lib/api";

const USER_TYPES = ["Deaf", "Hard-of-Hearing", "Hearing"] as const;
const COMM_METHODS = ["Sign Language", "Text", "Captions", "Speech"] as const;

interface UserMeResponse {
  email: string;
  profile: {
    full_name: string;
    user_type: (typeof USER_TYPES)[number];
    preferred_language: string;
    preferred_communication_methods: string[];
  } | null;
  accessibility_settings: {
    high_contrast: boolean;
    captions_enabled: boolean;
    sign_avatar_speed: "slow" | "normal" | "fast";
  } | null;
}

export default function ProfileSetupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [userType, setUserType] = useState<(typeof USER_TYPES)[number]>("Deaf");
  const [preferredLanguage, setPreferredLanguage] = useState("Indian Sign Language (ISL)");
  const [methods, setMethods] = useState<string[]>(["Sign Language"]);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [loadingPage, setLoadingPage] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch<UserMeResponse>("/api/auth/me")
      .then((user) => {
        if (user.profile) {
          setFullName(user.profile.full_name);
          setUserType(user.profile.user_type);
          setPreferredLanguage(user.profile.preferred_language);
          setMethods(user.profile.preferred_communication_methods);
        }
        if (user.accessibility_settings) {
          setCaptionsEnabled(user.accessibility_settings.captions_enabled);
          setHighContrast(user.accessibility_settings.high_contrast);
        }
      })
      .catch(() => {
        router.push("/login");
      })
      .finally(() => setLoadingPage(false));
  }, [router]);

  const toggleMethod = (method: string) => {
    setMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);

    try {
      await apiFetch("/api/users/profile", {
        method: "PUT",
        body: JSON.stringify({
          full_name: fullName,
          user_type: userType,
          preferred_language: preferredLanguage,
          preferred_communication_methods:
            methods.length > 0 ? methods : ["Sign Language"],
          high_contrast: highContrast,
          captions_enabled: captionsEnabled,
          sign_avatar_speed: "normal",
        }),
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  if (loadingPage) {
    return (
      <AuthCard title="Profile Setup" subtitle="Loading your preferences...">
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Profile & Accessibility"
      subtitle="Customize how SignBridge communicates with you."
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {saved && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Profile &amp; accessibility preferences saved!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-foreground">
            Full Name
          </label>
          <input
            id="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground"
          />
        </div>

        <div>
          <label htmlFor="userType" className="block text-sm font-medium text-foreground">
            User Type
          </label>
          <select
            id="userType"
            value={userType}
            onChange={(e) => setUserType(e.target.value as (typeof USER_TYPES)[number])}
            className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground"
          >
            {USER_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="language" className="block text-sm font-medium text-foreground">
            Preferred Language
          </label>
          <input
            id="language"
            type="text"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground"
          />
        </div>

        <div>
          <span className="block text-sm font-medium text-foreground">
            Communication Preferences
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {COMM_METHODS.map((method) => {
              const selected = methods.includes(method);
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => toggleMethod(method)}
                  aria-pressed={selected}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {method}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={captionsEnabled}
              onChange={(e) => setCaptionsEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>Enable live captions by default</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>High-contrast interface mode</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{saving ? "Saving..." : "Save Preferences"}</span>
        </button>
      </form>

      <button
        type="button"
        onClick={handleLogout}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-foreground"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        <span>Log Out</span>
      </button>
    </AuthCard>
  );
}
