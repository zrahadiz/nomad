// components/feedback/feedback-provider.tsx
import {
  AlertTriangle,
  Check,
  Info,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import {
  registerFeedbackHandlers,
  type FeedbackAlertItem,
  type FeedbackButton,
  type FeedbackToastItem,
  type FeedbackTone,
} from "@/lib/helper/feedback";

/* -------------------------------------------------------------------------- */
/* Tone styling                                                                */
/* -------------------------------------------------------------------------- */

function useToneStyle(tone: FeedbackTone): {
  Icon: LucideIcon;
  color: string;
  background: string;
} {
  const accent = useWorkspaceAccent();

  switch (tone) {
    case "success":
      return {
        Icon: Check,
        color: colors.success,
        background: colors.successLight,
      };
    case "warning":
      return {
        Icon: AlertTriangle,
        color: colors.warning,
        background: colors.warningLight,
      };
    case "error":
      return { Icon: X, color: colors.danger, background: colors.dangerLight };
    case "destructive":
      return {
        Icon: Trash2,
        color: colors.danger,
        background: colors.dangerLight,
      };
    default:
      return {
        Icon: Info,
        color: accent.accent,
        background: accent.accentLight,
      };
  }
}

/* -------------------------------------------------------------------------- */
/* Overlay: above everything, including native modal screens on iOS            */
/* -------------------------------------------------------------------------- */

function Overlay({ children }: { children: ReactNode }) {
  if (Platform.OS === "ios") {
    return (
      <FullWindowOverlay>
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {children}
        </View>
      </FullWindowOverlay>
    );
  }

  return (
    <View style={styles.androidOverlay} pointerEvents="box-none">
      {children}
    </View>
  );
}

function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return reduceMotion;
}

/* -------------------------------------------------------------------------- */
/* Dialog                                                                      */
/* -------------------------------------------------------------------------- */

function DialogView({
  item,
  onDismiss,
}: {
  item: FeedbackAlertItem;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  const accent = useWorkspaceAccent();
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }

    Animated.spring(progress, {
      toValue: 1,
      damping: 18,
      stiffness: 240,
      mass: 0.8,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [progress, reduceMotion]);

  const buttons: FeedbackButton[] =
    item.buttons && item.buttons.length > 0
      ? item.buttons
      : [{ text: t("common.ok", { defaultValue: "OK" }) }];

  const hasDestructive = buttons.some(
    (button) => button.style === "destructive",
  );
  const tone: FeedbackTone =
    item.options?.tone ?? (hasDestructive ? "destructive" : "info");
  const { Icon, color, background } = useToneStyle(tone);
  const cancelable = item.options?.cancelable !== false;
  const sideBySide = buttons.length === 2;

  const press = (button: FeedbackButton) => {
    onDismiss();
    void button.onPress?.();
  };

  return (
    <View style={styles.dialogRoot} pointerEvents="box-none">
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={cancelable ? onDismiss : undefined}
          accessibilityRole="button"
          accessibilityLabel={t("common.close", { defaultValue: "Close" })}
          accessible={cancelable}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.card,
          {
            opacity: progress,
            transform: [
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.94, 1],
                }),
              },
            ],
          },
        ]}
        accessibilityViewIsModal
        accessibilityRole="alert"
      >
        <View style={[styles.iconTile, { backgroundColor: background }]}>
          <Icon size={26} color={color} strokeWidth={2.2} />
        </View>

        <Text style={styles.title}>{item.title}</Text>

        {item.message ? (
          <Text style={styles.message}>{item.message}</Text>
        ) : null}

        <View style={[styles.buttons, sideBySide && styles.buttonsRow]}>
          {buttons.map((button, index) => {
            const isDestructive = button.style === "destructive";
            const isCancel = button.style === "cancel";
            const isPrimary = !isCancel && (isDestructive || !hasDestructive);

            const backgroundColor = isDestructive
              ? colors.danger
              : isPrimary
                ? accent.accent
                : colors.background;

            const textColor = isPrimary ? colors.textOnPrimary : colors.text;

            return (
              <Pressable
                key={`${button.text ?? "button"}-${index}`}
                onPress={() => press(button)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.button,
                  sideBySide && styles.buttonFlex,
                  { backgroundColor },
                  !isPrimary && styles.buttonSecondary,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={[styles.buttonText, { color: textColor }]}>
                  {button.text ?? t("common.ok", { defaultValue: "OK" })}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Toast                                                                       */
/* -------------------------------------------------------------------------- */

function ToastView({
  item,
  onDone,
}: {
  item: FeedbackToastItem;
  onDone: () => void;
}) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;

  const tone = item.options?.tone ?? "info";
  const duration = item.options?.duration ?? 2800;
  const { Icon, color, background } = useToneStyle(tone);

  useEffect(() => {
    const animate = (toValue: number, then?: () => void) => {
      if (reduceMotion) {
        progress.setValue(toValue);
        then?.();
        return;
      }

      Animated.timing(progress, {
        toValue,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }).start(({ finished }) => {
        if (finished) then?.();
      });
    };

    animate(1);
    const timer = setTimeout(() => animate(0, onDone), duration);

    return () => clearTimeout(timer);
  }, [duration, onDone, progress, reduceMotion]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.toastWrap,
        {
          top: insets.top + spacing.sm,
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-16, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable
        onPress={onDone}
        style={styles.toast}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <View style={[styles.toastIcon, { backgroundColor: background }]}>
          <Icon size={16} color={color} strokeWidth={2.4} />
        </View>
        <Text style={styles.toastText} numberOfLines={3}>
          {item.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/* Provider                                                                    */
/* -------------------------------------------------------------------------- */

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<FeedbackAlertItem[]>([]);
  const [toast, setToast] = useState<FeedbackToastItem | null>(null);
  const counter = useRef(0);

  useEffect(
    () =>
      registerFeedbackHandlers({
        alert: (item) => {
          counter.current += 1;
          setQueue((current) => [...current, { ...item, id: counter.current }]);
        },
        toast: (item) => {
          counter.current += 1;
          setToast({ ...item, id: counter.current });
        },
      }),
    [],
  );

  const current = queue[0] ?? null;

  const dismissDialog = useCallback(() => {
    setQueue((items) => items.slice(1));
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Android back button closes the dialog.
  useEffect(() => {
    if (!current) return;

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (current.options?.cancelable !== false) dismissDialog();
        return true;
      },
    );

    return () => subscription.remove();
  }, [current, dismissDialog]);

  return (
    <View style={styles.flex}>
      {children}

      {(current || toast) && (
        <Overlay>
          {toast && (
            <ToastView key={toast.id} item={toast} onDone={dismissToast} />
          )}
          {current && (
            <DialogView
              key={current.id}
              item={current}
              onDismiss={dismissDialog}
            />
          )}
        </Overlay>
      )}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                      */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },

  androidOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    elevation: 1000,
  },

  /* Dialog */
  dialogRoot: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },

  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(42,38,32,0.5)",
  },

  card: {
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
    shadowColor: "#3A2F1F",
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },

  iconTile: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },

  title: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontFamily: fonts.display.semibold,
    textAlign: "center",
  },

  message: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 21,
    textAlign: "center",
  },

  buttons: {
    alignSelf: "stretch",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },

  buttonsRow: {
    flexDirection: "row",
  },

  button: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
  },

  buttonFlex: {
    flex: 1,
  },

  buttonSecondary: {
    borderWidth: 1,
    borderColor: colors.border,
  },

  buttonPressed: {
    opacity: 0.85,
  },

  buttonText: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  /* Toast */
  toastWrap: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    alignItems: "center",
  },

  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    shadowColor: "#3A2F1F",
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },

  toastIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },

  toastText: {
    flexShrink: 1,
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
  },
});
