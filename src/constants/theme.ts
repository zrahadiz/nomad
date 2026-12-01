// constants/theme.ts
// Nomad brand kit. Additive: every existing key is kept, so current screens keep working.
// Brand: calm, warm, trustworthy, with a touch of adventure.

import "@/global.css";

import { Platform } from "react-native";

export const colors = {
  // Core (forest green stays as the "home base" color)
  primary: "#245C45",
  primaryDark: "#194733",
  primaryLight: "#DCE8DD",

  // Warmer paper-like neutrals (was cool gray-cream)
  background: "#F6F1E7",
  surface: "#FFFDF8",

  text: "#2A2620",
  textSecondary: "#8A8174",
  border: "#E9E1D2",

  success: "#3E8B65",
  warning: "#D99A35",
  danger: "#C65B50",

  textOnPrimary: "#FFFFFF",
  textOnPrimaryMuted: "#DCE8DD",
  onPrimarySubtle: "rgba(255,255,255,0.14)",
  successLight: "#E4F1EA",
  warningLight: "#FFF5E5",
  dangerLight: "#FCEDEA",

  // NEW: secondary accent "Terracotta" for brand moments (stamps, highlights, empty states)
  accent: "#C8693F",
  accentDark: "#A4512D",
  accentLight: "#F6E1D4",
  textOnAccent: "#FFFFFF",

  // NEW: extra warm tones
  sand: "#EDE4D3", // pressed states, subtle fills, dotted routes
  sandDark: "#D8CCB5",
};

// NEW: one accent per workspace, so switching workspace changes the mood of the app.
export type WorkspaceAccent = {
  key: string;
  accent: string; // strong: hero cards, active chips
  accentDark: string; // pressed / text on light
  accentLight: string; // tinted backgrounds
  onAccent: string; // text on `accent`
};

export const workspaceAccents: WorkspaceAccent[] = [
  {
    key: "forest",
    accent: "#245C45",
    accentDark: "#194733",
    accentLight: "#DCE8DD",
    onAccent: "#FFFFFF",
  },
  {
    key: "terracotta",
    accent: "#C8693F",
    accentDark: "#A4512D",
    accentLight: "#F6E1D4",
    onAccent: "#FFFFFF",
  },
  {
    key: "ocean",
    accent: "#2F6E8E",
    accentDark: "#22536C",
    accentLight: "#D9E8F0",
    onAccent: "#FFFFFF",
  },
  {
    key: "saffron",
    accent: "#C98B1E",
    accentDark: "#9F6D12",
    accentLight: "#F7E8C6",
    onAccent: "#FFFFFF",
  },
  {
    key: "plum",
    accent: "#7A4A6D",
    accentDark: "#5E3753",
    accentLight: "#EBDAE6",
    onAccent: "#FFFFFF",
  },
  {
    key: "olive",
    accent: "#6B7A3A",
    accentDark: "#525F2A",
    accentLight: "#E6EAD0",
    onAccent: "#FFFFFF",
  },
];

// Optional: pin well-known countries to a fixed accent (ISO 3166-1 alpha-2).
const countryAccentKey: Record<string, string> = {
  ID: "terracotta",
  TH: "saffron",
  VN: "olive",
  JP: "plum",
  PT: "ocean",
  ES: "saffron",
  MX: "olive",
  US: "ocean",
  GB: "plum",
  SG: "terracotta",
  MY: "forest",
};

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Returns a stable accent for a workspace.
 * Pass a country code when you have one (preferred), otherwise any stable id/name.
 */
export function getWorkspaceAccent(
  workspaceKey?: string | null,
  countryCode?: string | null,
): WorkspaceAccent {
  const pinned = countryCode
    ? countryAccentKey[countryCode.toUpperCase()]
    : undefined;
  if (pinned) {
    const found = workspaceAccents.find((a) => a.key === pinned);
    if (found) return found;
  }
  if (!workspaceKey) return workspaceAccents[0];
  return workspaceAccents[hashString(workspaceKey) % workspaceAccents.length];
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 40,
};

// Slightly rounder = friendlier
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 999,
};

// NEW: font families. React Native needs one family name per weight when using custom fonts.
// Body: Plus Jakarta Sans. Display (big amounts, screen titles): Bricolage Grotesque.
// Names match @expo-google-fonts export names, so pass them straight to useFonts().
export const fonts = {
  body: {
    regular: "PlusJakartaSans_400Regular",
    medium: "PlusJakartaSans_500Medium",
    semibold: "PlusJakartaSans_600SemiBold",
    bold: "PlusJakartaSans_700Bold",
  },
  display: {
    medium: "BricolageGrotesque_500Medium",
    semibold: "BricolageGrotesque_600SemiBold",
    bold: "BricolageGrotesque_700Bold",
  },
};

export const typography = {
  size: {
    xs: 11,
    caption: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 24,
    xxl: 28,
    xxxl: 32,
  },
  weight: {
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
  },
  // NEW: ready-to-spread styles, e.g. style={typography.family.body.semibold}
  family: {
    body: {
      regular: { fontFamily: fonts.body.regular },
      medium: { fontFamily: fonts.body.medium },
      semibold: { fontFamily: fonts.body.semibold },
      bold: { fontFamily: fonts.body.bold },
    },
    display: {
      medium: { fontFamily: fonts.display.medium },
      semibold: { fontFamily: fonts.display.semibold },
      bold: { fontFamily: fonts.display.bold },
    },
  },
};

// NEW: maps an existing fontWeight to the matching body font family (used by the codemod / <AppText>)
export const bodyFontForWeight = (
  weight: "400" | "500" | "600" | "700" | undefined,
): string => {
  switch (weight) {
    case "500":
      return fonts.body.medium;
    case "600":
      return fonts.body.semibold;
    case "700":
      return fonts.body.bold;
    default:
      return fonts.body.regular;
  }
};

// Kept from your previous theme so existing imports of `Fonts` keep working.
// Safe to delete once nothing imports it (search for `Fonts.`).
export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

// Warm-tinted shadows (brown, not gray) feel softer on the cream background
export const shadow = {
  card: {
    shadowColor: "#3A2F1F",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
};
