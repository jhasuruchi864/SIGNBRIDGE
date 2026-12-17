"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api";
import {
  DEFAULT_ACCESSIBILITY_SETTINGS,
  type AccessibilitySettingsData,
} from "@/types/accessibility";

interface AccessibilityContextValue {
  settings: AccessibilitySettingsData;
  activeSettings: AccessibilitySettingsData;
  previewSettings: AccessibilitySettingsData | null;
  setPreviewSettings: (next: AccessibilitySettingsData | null) => void;
  saveSettings: (next: AccessibilitySettingsData) => Promise<void>;
  resetSettings: () => Promise<void>;
  loading: boolean;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function applyAttributesToDocument(s: AccessibilitySettingsData) {
  const root = document.documentElement;
  const resolvedTheme =
    s.theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : s.theme;

  root.setAttribute("data-theme", resolvedTheme);
  root.setAttribute("data-contrast", s.contrast_mode);
  root.setAttribute("data-font-size", s.font_size);
  root.setAttribute("data-font-family", s.font_family);
  root.setAttribute("data-text-spacing", s.text_spacing);
  root.setAttribute("data-line-height", s.line_height);
  root.setAttribute(
    "data-reduce-motion",
    String(s.reduce_motion || s.disable_decorative_animations)
  );
  root.setAttribute("data-large-targets", String(s.large_touch_targets));
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettingsData>(
    DEFAULT_ACCESSIBILITY_SETTINGS
  );
  const [previewSettings, setPreviewSettings] =
    useState<AccessibilitySettingsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<AccessibilitySettingsData>("/api/users/accessibility-settings")
      .then((data) => setSettings(data))
      .catch(() => {
        // Guest users or unauthenticated sessions use defaults
      })
      .finally(() => setLoading(false));
  }, []);

  const activeSettings = previewSettings ?? settings;

  useEffect(() => {
    applyAttributesToDocument(activeSettings);
  }, [activeSettings]);

  const saveSettings = useCallback(async (next: AccessibilitySettingsData) => {
    const saved = await apiFetch<AccessibilitySettingsData>(
      "/api/users/accessibility-settings",
      {
        method: "PUT",
        body: JSON.stringify(next),
      }
    );
    setSettings(saved);
    setPreviewSettings(null);
  }, []);

  const resetSettings = useCallback(async () => {
    const saved = await apiFetch<AccessibilitySettingsData>(
      "/api/users/accessibility-settings",
      {
        method: "PUT",
        body: JSON.stringify(DEFAULT_ACCESSIBILITY_SETTINGS),
      }
    );
    setSettings(saved);
    setPreviewSettings(null);
  }, []);

  return (
    <AccessibilityContext.Provider
      value={{
        settings,
        activeSettings,
        previewSettings,
        setPreviewSettings,
        saveSettings,
        resetSettings,
        loading,
      }}
    >
      {activeSettings.skip_to_content && (
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
        >
          Skip to main content
        </a>
      )}
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error("useAccessibility must be used within AccessibilityProvider");
  }
  return ctx;
}
