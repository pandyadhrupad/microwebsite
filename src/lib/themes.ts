import type { ThemePresetId } from "@/widgets/schema";

export interface ThemePresetDefinition {
  id: ThemePresetId;
  name: string;
  description: string;
  pageBackground: string;
  pageForeground: string;
  surfaceBackground: string;
  surfaceBorder: string;
  accentColor: string;
  accentForeground: string;
  mutedForeground: string;
  backgroundPattern: string;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemePresetDefinition> = {
  "paper-cream": {
    id: "paper-cream",
    name: "Paper Cream",
    description: "Warm archival stationery with soft dot-grid texture and terracotta ink.",
    pageBackground: "#FAF6EE",
    pageForeground: "#1F1B18",
    surfaceBackground: "#FFFDF8",
    surfaceBorder: "#E4DAC7",
    accentColor: "#D95D39",
    accentForeground: "#FFFDF8",
    mutedForeground: "#6B6157",
    backgroundPattern:
      "radial-gradient(rgba(120, 102, 82, 0.16) 1px, transparent 1px)",
  },
  "midnight-crt": {
    id: "midnight-crt",
    name: "Midnight CRT",
    description: "Late-night phosphor terminal with crisp borders and mint glow.",
    pageBackground: "#0D1117",
    pageForeground: "#E6EDF3",
    surfaceBackground: "#161B22",
    surfaceBorder: "#30363D",
    accentColor: "#3FB950",
    accentForeground: "#0D1117",
    mutedForeground: "#8B949E",
    backgroundPattern:
      "linear-gradient(to bottom, rgba(255, 255, 255, 0.025) 1px, transparent 1px)",
  },
  "brutalist-ink": {
    id: "brutalist-ink",
    name: "Brutalist Ink",
    description: "High-contrast zine grid with stark edges and offset ink shadows.",
    pageBackground: "#F4F4F0",
    pageForeground: "#111111",
    surfaceBackground: "#FFFFFF",
    surfaceBorder: "#111111",
    accentColor: "#FF3B30",
    accentForeground: "#FFFFFF",
    mutedForeground: "#4A4A4A",
    backgroundPattern:
      "linear-gradient(to right, rgba(17, 17, 17, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(17, 17, 17, 0.05) 1px, transparent 1px)",
  },
  "pastel-stickerbook": {
    id: "pastel-stickerbook",
    name: "Pastel Stickerbook",
    description: "Playful lilac notebook with candy borders and expressive stickers.",
    pageBackground: "#F7F1FF",
    pageForeground: "#241B35",
    surfaceBackground: "#FFFFFF",
    surfaceBorder: "#D8C6F7",
    accentColor: "#7C3AED",
    accentForeground: "#FFFFFF",
    mutedForeground: "#6A5A86",
    backgroundPattern:
      "radial-gradient(rgba(124, 58, 237, 0.14) 1.2px, transparent 1.2px)",
  },
};

export function getThemePreset(id: ThemePresetId): ThemePresetDefinition {
  return THEME_PRESETS[id];
}
