from typing import Literal
from pydantic import BaseModel, Field

FontSize = Literal["small", "medium", "large", "extra-large"]
FontFamily = Literal["default", "easy-read", "dyslexia-friendly"]
TextSpacing = Literal["normal", "increased"]
LineHeight = Literal["normal", "relaxed"]
ContrastMode = Literal["default", "high", "enhanced"]
ThemeMode = Literal["light", "dark", "system"]
CaptionSize = Literal["small", "medium", "large"]
CaptionBackground = Literal["dark", "light", "transparent"]
CaptionPosition = Literal["bottom", "top"]
CaptionLanguage = Literal["en", "hi", "isl-gloss"]


class AccessibilitySettingsPayload(BaseModel):
    # Display & Text
    font_size: FontSize = "medium"
    font_family: FontFamily = "default"
    text_spacing: TextSpacing = "normal"
    line_height: LineHeight = "normal"

    # Color & Contrast
    contrast_mode: ContrastMode = "default"
    reduced_clutter: bool = False

    # Theme
    theme: ThemeMode = "light"

    # Captions & Subtitles
    captions_enabled: bool = True
    caption_size: CaptionSize = "medium"
    caption_background: CaptionBackground = "dark"
    caption_position: CaptionPosition = "bottom"
    caption_language: CaptionLanguage = "en"

    # Communication Preferences
    preferred_communication_methods: list[str] = Field(
        default_factory=lambda: ["Indian Sign Language (ISL)"]
    )

    # Motion & Animation
    reduce_motion: bool = False
    disable_decorative_animations: bool = False
    reduce_transitions: bool = False

    # Keyboard & Interaction
    keyboard_focus_highlight: bool = True
    large_touch_targets: bool = False
    skip_to_content: bool = True

    # Visual Notifications
    visual_alerts: bool = True
    in_app_notifications: bool = True
    caption_alerts: bool = True
    highlight_important_notifications: bool = True
