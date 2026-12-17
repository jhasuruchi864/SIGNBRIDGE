export type FontSize = "small" | "medium" | "large" | "extra-large";
export type FontFamily = "default" | "easy-read" | "dyslexia-friendly";
export type TextSpacing = "normal" | "increased";
export type LineHeight = "normal" | "relaxed";
export type ContrastMode = "default" | "high" | "enhanced";
export type ThemeMode = "light" | "dark" | "system";
export type CaptionSize = "small" | "medium" | "large";
export type CaptionBackground = "dark" | "light" | "transparent";
export type CaptionPosition = "bottom" | "top";
export type CaptionLanguage = "en" | "hi" | "isl-gloss";

export interface AccessibilitySettingsData {
  font_size: FontSize;
  font_family: FontFamily;
  text_spacing: TextSpacing;
  line_height: LineHeight;
  contrast_mode: ContrastMode;
  reduced_clutter: boolean;
  theme: ThemeMode;
  captions_enabled: boolean;
  caption_size: CaptionSize;
  caption_background: CaptionBackground;
  caption_position: CaptionPosition;
  caption_language: CaptionLanguage;
  preferred_communication_methods: string[];
  reduce_motion: boolean;
  disable_decorative_animations: boolean;
  reduce_transitions: boolean;
  keyboard_focus_highlight: boolean;
  large_touch_targets: boolean;
  skip_to_content: boolean;
  visual_alerts: boolean;
  in_app_notifications: boolean;
  caption_alerts: boolean;
  highlight_important_notifications: boolean;
}

export const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettingsData = {
  font_size: "medium",
  font_family: "default",
  text_spacing: "normal",
  line_height: "normal",
  contrast_mode: "default",
  reduced_clutter: false,
  theme: "light",
  captions_enabled: true,
  caption_size: "medium",
  caption_background: "dark",
  caption_position: "bottom",
  caption_language: "en",
  preferred_communication_methods: ["Indian Sign Language (ISL)"],
  reduce_motion: false,
  disable_decorative_animations: false,
  reduce_transitions: false,
  keyboard_focus_highlight: true,
  large_touch_targets: false,
  skip_to_content: true,
  visual_alerts: true,
  in_app_notifications: true,
  caption_alerts: true,
  highlight_important_notifications: true,
};
