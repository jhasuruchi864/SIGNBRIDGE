"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Accessibility,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Eye,
  HelpCircle,
  Keyboard,
  Loader2,
  Lock,
  MessageSquare,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  Sparkles,
  Subtitles,
  Type,
  User,
} from "lucide-react";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";
import {
  DEFAULT_ACCESSIBILITY_SETTINGS,
  type AccessibilitySettingsData,
} from "@/types/accessibility";

const SETTINGS_NAV = [
  { label: "Edit Profile", href: "/profile-setup", icon: User, active: false },
  { label: "Account Information", href: "/profile-setup", icon: Sliders, active: false },
  { label: "Password & Security", href: "/forgot-password", icon: Lock, active: false },
  {
    label: "Accessibility",
    href: "/dashboard/settings/accessibility",
    icon: Accessibility,
    active: true,
  },
  { label: "Communication Preferences", href: "#communication", icon: MessageSquare, active: false },
  { label: "Notifications", href: "#notifications", icon: Bell, active: false },
  { label: "Privacy", href: "/dashboard", icon: Shield, active: false },
  { label: "Help & Support", href: "/#contact", icon: HelpCircle, active: false },
];

const COMM_OPTIONS = [
  "Indian Sign Language (ISL)",
  "Text",
  "Speech",
  "Captions",
];

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-background p-4">
      <div>
        <label htmlFor={id} className="block text-sm font-semibold text-foreground">
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-primary" : "bg-border"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export default function AccessibilitySettingsPage() {
  const { settings, previewSettings, setPreviewSettings, saveSettings, resetSettings } =
    useAccessibility();
  const draft = previewSettings ?? settings;
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateDraft = <K extends keyof AccessibilitySettingsData>(
    key: K,
    value: AccessibilitySettingsData[K]
  ) => {
    const next = { ...draft, [key]: value };
    setPreviewSettings(next);
    setStatusMessage(null);
  };

  const toggleCommMethod = (method: string) => {
    const exists = draft.preferred_communication_methods.includes(method);
    const next = exists
      ? draft.preferred_communication_methods.filter((m) => m !== method)
      : [...draft.preferred_communication_methods, method];
    updateDraft(
      "preferred_communication_methods",
      next.length > 0 ? next : ["Indian Sign Language (ISL)"]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await saveSettings(draft);
      setStatusMessage("Accessibility settings saved successfully.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Please log in to save settings permanently."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await resetSettings();
      setStatusMessage("Accessibility settings reset to defaults.");
    } catch {
      setPreviewSettings(DEFAULT_ACCESSIBILITY_SETTINGS);
      setStatusMessage("Preview reset to defaults.");
    } finally {
      setSaving(false);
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
            <h1 className="text-lg font-bold text-foreground sm:text-xl">
              Accessibility Settings
            </h1>
          </div>
          <Link href="/" className="text-lg font-bold text-foreground">
            Sign<span className="text-primary">Bridge</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Instagram-inspired Settings Sidebar */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Settings Navigation"
            className="rounded-3xl border border-border bg-card p-3 shadow-sm"
          >
            <ul className="space-y-1">
              {SETTINGS_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        item.active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-primary/5 hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        {/* Center: Settings Controls */}
        <main className="space-y-6 lg:col-span-6">
          {statusMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {errorMessage}
            </div>
          )}

          {/* 1. Display & Text */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Type className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-bold">Display &amp; Text</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="font-size" className="block text-sm font-medium">
                  Font Size
                </label>
                <select
                  id="font-size"
                  value={draft.font_size}
                  onChange={(e) =>
                    updateDraft(
                      "font_size",
                      e.target.value as AccessibilitySettingsData["font_size"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                  <option value="extra-large">Extra Large</option>
                </select>
              </div>

              <div>
                <label htmlFor="font-family" className="block text-sm font-medium">
                  Font Family
                </label>
                <select
                  id="font-family"
                  value={draft.font_family}
                  onChange={(e) =>
                    updateDraft(
                      "font_family",
                      e.target.value as AccessibilitySettingsData["font_family"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="default">Default</option>
                  <option value="easy-read">Easy-to-Read</option>
                  <option value="dyslexia-friendly">Dyslexia-Friendly</option>
                </select>
              </div>

              <div>
                <label htmlFor="text-spacing" className="block text-sm font-medium">
                  Text Spacing
                </label>
                <select
                  id="text-spacing"
                  value={draft.text_spacing}
                  onChange={(e) =>
                    updateDraft(
                      "text_spacing",
                      e.target.value as AccessibilitySettingsData["text_spacing"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="normal">Normal</option>
                  <option value="increased">Increased</option>
                </select>
              </div>

              <div>
                <label htmlFor="line-height" className="block text-sm font-medium">
                  Line Height
                </label>
                <select
                  id="line-height"
                  value={draft.line_height}
                  onChange={(e) =>
                    updateDraft(
                      "line_height",
                      e.target.value as AccessibilitySettingsData["line_height"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="normal">Normal</option>
                  <option value="relaxed">Relaxed</option>
                </select>
              </div>
            </div>
          </section>

          {/* 2. Theme & Contrast */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-bold">Theme &amp; Contrast</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="theme-mode" className="block text-sm font-medium">
                  Theme
                </label>
                <select
                  id="theme-mode"
                  value={draft.theme}
                  onChange={(e) =>
                    updateDraft(
                      "theme",
                      e.target.value as AccessibilitySettingsData["theme"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                  <option value="system">System Default</option>
                </select>
              </div>

              <div>
                <label htmlFor="contrast-mode" className="block text-sm font-medium">
                  Contrast Mode
                </label>
                <select
                  id="contrast-mode"
                  value={draft.contrast_mode}
                  onChange={(e) =>
                    updateDraft(
                      "contrast_mode",
                      e.target.value as AccessibilitySettingsData["contrast_mode"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="default">Default</option>
                  <option value="high">High Contrast</option>
                  <option value="enhanced">Enhanced Text Contrast</option>
                </select>
              </div>
            </div>

            <ToggleRow
              id="reduced-clutter"
              label="Reduced Visual Clutter"
              description="Simplify decorative elements for clearer focus."
              checked={draft.reduced_clutter}
              onChange={(val) => updateDraft("reduced_clutter", val)}
            />
          </section>

          {/* 3. Captions & Subtitles */}
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Subtitles className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-bold">Captions &amp; Subtitles</h2>
            </div>

            <ToggleRow
              id="captions-enabled"
              label="Enable Captions by Default"
              description="Automatically display captions on supported media."
              checked={draft.captions_enabled}
              onChange={(val) => updateDraft("captions_enabled", val)}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="caption-size" className="block text-sm font-medium">
                  Caption Text Size
                </label>
                <select
                  id="caption-size"
                  value={draft.caption_size}
                  onChange={(e) =>
                    updateDraft(
                      "caption_size",
                      e.target.value as AccessibilitySettingsData["caption_size"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </select>
              </div>

              <div>
                <label htmlFor="caption-lang" className="block text-sm font-medium">
                  Preferred Caption Language
                </label>
                <select
                  id="caption-lang"
                  value={draft.caption_language}
                  onChange={(e) =>
                    updateDraft(
                      "caption_language",
                      e.target.value as AccessibilitySettingsData["caption_language"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="isl-gloss">ISL Gloss</option>
                </select>
              </div>
            </div>
          </section>

          {/* 4. Communication Preferences */}
          <section
            id="communication"
            className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-bold">Communication Preferences</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {COMM_OPTIONS.map((method) => {
                const selected =
                  draft.preferred_communication_methods.includes(method);
                return (
                  <button
                    key={method}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleCommMethod(method)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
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
          </section>

          {/* 5. Motion, Keyboard & Visual Notifications */}
          <section
            id="notifications"
            className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3"
          >
            <div className="flex items-center gap-2 mb-2">
              <Keyboard className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-bold">Motion, Keyboard &amp; Alerts</h2>
            </div>

            <ToggleRow
              id="reduce-motion"
              label="Reduce Motion"
              description="Minimize animations and transitions across SignBridge."
              checked={draft.reduce_motion}
              onChange={(val) => updateDraft("reduce_motion", val)}
            />
            <ToggleRow
              id="large-targets"
              label="Large Touch Targets"
              description="Increase button and input sizes for easier interaction."
              checked={draft.large_touch_targets}
              onChange={(val) => updateDraft("large_touch_targets", val)}
            />
            <ToggleRow
              id="visual-alerts"
              label="Visual Notification Alerts"
              description="Show clear visual banners instead of relying on audio."
              checked={draft.visual_alerts}
              onChange={(val) => updateDraft("visual_alerts", val)}
            />
          </section>
        </main>

        {/* Right: Live Accessibility Preview & Actions */}
        <aside className="lg:col-span-3">
          <div className="sticky top-24 space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-base font-bold">Live Preview</h2>
            </div>

            <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>SignBridge Sample</span>
              </div>
              <p className="text-sm font-medium text-foreground">
                &ldquo;Welcome! Your accessibility preferences apply live across
                every page.&rdquo;
              </p>
              {draft.captions_enabled && (
                <div className="rounded-lg bg-foreground px-3 py-2 text-xs text-background">
                  [Captions ({draft.caption_language.toUpperCase()})]: Hello, nice to meet you!
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{saving ? "Saving..." : "Save Settings"}</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground hover:bg-primary/5 hover:text-foreground"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset to Defaults</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
