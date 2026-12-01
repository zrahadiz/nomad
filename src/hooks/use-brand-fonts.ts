// hooks/use-brand-fonts.ts
import {
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
} from "@expo-google-fonts/bricolage-grotesque";
import {
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { useFonts } from "expo-font";
import { Text, TextInput } from "react-native";

import { fonts } from "@/constants/theme";

let defaultsApplied = false;

// Plain <Text> / <TextInput> without an explicit fontFamily fall back to the body font.
function applyDefaultFont() {
  if (defaultsApplied) return;
  defaultsApplied = true;
  const base = { fontFamily: fonts.body.regular };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const C of [Text, TextInput] as any[]) {
    const prev = C.defaultProps ?? {};
    C.defaultProps = { ...prev, style: [base, prev.style] };
  }
}

export function useBrandFonts() {
  const [loaded, error] = useFonts({
    [fonts.body.regular]: PlusJakartaSans_400Regular,
    [fonts.body.medium]: PlusJakartaSans_500Medium,
    [fonts.body.semibold]: PlusJakartaSans_600SemiBold,
    [fonts.body.bold]: PlusJakartaSans_700Bold,
    [fonts.display.medium]: BricolageGrotesque_500Medium,
    [fonts.display.semibold]: BricolageGrotesque_600SemiBold,
    [fonts.display.bold]: BricolageGrotesque_700Bold,
  });
  if (loaded) applyDefaultFont();
  return loaded || !!error; // on error, fall back to system fonts instead of blocking the app
}
