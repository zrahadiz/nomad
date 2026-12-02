import { StyleSheet, View } from "react-native";

import { getIconComponent } from "@/constants/icons";
import { colors, radius } from "@/constants/theme";

type AppIconProps = {
  name: string;
  color?: string;
  size?: number;
  iconSize?: number;
  background?: boolean;
  backgroundColor?: string;
  shape?: "circle" | "rounded";
};

export function AppIcon({
  name,
  color = colors.primary,
  size = 40,
  iconSize = 20,
  background = true,
  backgroundColor,
  shape = "rounded",
}: AppIconProps) {
  const Icon = getIconComponent(name);

  if (!background) {
    return <Icon size={iconSize} color={color} strokeWidth={1.8} />;
  }

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: shape === "circle" ? radius.full : radius.md,
          backgroundColor: backgroundColor ?? `${color}20`,
        },
      ]}
    >
      <Icon size={iconSize} color={color} strokeWidth={1.8} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
