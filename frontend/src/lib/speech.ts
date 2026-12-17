export interface LanguageOption {
  code: string;
  label: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en-IN", label: "English (India)" },
  { code: "hi-IN", label: "Hindi (India)" },
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
];

export interface BrowserSpeechCapabilities {
  speechRecognitionSupported: boolean;
  speechSynthesisSupported: boolean;
}

export function getBrowserSpeechCapabilities(): BrowserSpeechCapabilities {
  if (typeof window === "undefined") {
    return { speechRecognitionSupported: false, speechSynthesisSupported: false };
  }
  const win = window as unknown as Record<string, unknown>;
  const hasRecognition = Boolean(
    win.SpeechRecognition || win.webkitSpeechRecognition
  );
  const hasSynthesis = "speechSynthesis" in window;
  return {
    speechRecognitionSupported: hasRecognition,
    speechSynthesisSupported: hasSynthesis,
  };
}

export function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}
