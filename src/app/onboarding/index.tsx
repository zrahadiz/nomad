import { useRouter } from "expo-router";
import {
  ArrowLeft,
  ArrowRight,
  ChartPie,
  Globe,
  ReceiptText,
  Wallet,
} from "lucide-react-native";
import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, fonts, typography } from "@/constants/theme";

const TOTAL_SLIDES = 4;
const SWIPE_THRESHOLD = 60;

export default function OnboardingScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const [currentSlide, setCurrentSlide] = useState(0);

  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const isAnimating = useRef(false);

  const slides = [
    {
      key: "welcome",
      icon: Wallet,
      label: t("onboarding.slides.welcome.label"),
      title: t("onboarding.slides.welcome.title"),
      description: t("onboarding.slides.welcome.description"),
    },
    {
      key: "accounts",
      icon: ReceiptText,
      label: t("onboarding.slides.accounts.label"),
      title: t("onboarding.slides.accounts.title"),
      description: t("onboarding.slides.accounts.description"),
    },
    {
      key: "budget",
      icon: ChartPie,
      label: t("onboarding.slides.budget.label"),
      title: t("onboarding.slides.budget.title"),
      description: t("onboarding.slides.budget.description"),
    },
    {
      key: "currency",
      icon: Globe,
      label: t("onboarding.slides.currency.label"),
      title: t("onboarding.slides.currency.title"),
      description: t("onboarding.slides.currency.description"),
    },
  ];

  const isFirstSlide = currentSlide === 0;
  const isLastSlide = currentSlide === TOTAL_SLIDES - 1;

  const goToLogin = () => {
    router.replace("/sign-in");
  };

  const navigateToSlide = useCallback(
    (direction: -1 | 1) => {
      if (isAnimating.current) return;

      const nextSlide = currentSlide + direction;

      if (nextSlide < 0 || nextSlide >= TOTAL_SLIDES) {
        return;
      }

      isAnimating.current = true;

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 130,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: direction === 1 ? -35 : 35,
          duration: 180,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished) {
          isAnimating.current = false;
          return;
        }

        setCurrentSlide(nextSlide);

        translateX.setValue(direction === 1 ? 35 : -35);
        opacity.setValue(0);

        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 250,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.spring(translateX, {
            toValue: 0,
            damping: 18,
            stiffness: 140,
            mass: 0.8,
            useNativeDriver: true,
          }),
        ]).start(() => {
          isAnimating.current = false;
        });
      });
    },
    [currentSlide, opacity, translateX],
  );

  const goToPreviousSlide = () => {
    navigateToSlide(-1);
  };

  const goToNextSlide = () => {
    if (isLastSlide) {
      goToLogin();
      return;
    }

    navigateToSlide(1);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) => {
          const { dx, dy } = gestureState;

          return Math.abs(dx) > 20 && Math.abs(dx) > Math.abs(dy) * 1.2;
        },

        onPanResponderRelease: (_, gestureState) => {
          const { dx, dy } = gestureState;

          if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy)) {
            return;
          }

          if (dx < 0) {
            navigateToSlide(1);
          } else {
            navigateToSlide(-1);
          }
        },
      }),
    [navigateToSlide],
  );

  const currentSlideData = slides[currentSlide];
  const SlideIcon = currentSlideData.icon;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>nomad</Text>

        {!isLastSlide ? (
          <Pressable
            onPress={goToLogin}
            hitSlop={12}
            style={({ pressed }) => [
              styles.skipButton,
              pressed && styles.skipButtonPressed,
            ]}
          >
            <Text style={styles.skipText}>{t("onboarding.skip")}</Text>

            <ArrowRight size={15} color={colors.textSecondary} />
          </Pressable>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      {/* Slide content */}
      <Animated.View
        style={[
          styles.slideContent,
          {
            opacity,
            transform: [{ translateX }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        {/* Illustration */}
        <View style={styles.illustrationContainer}>
          <View style={styles.illustrationOuter}>
            <View style={styles.illustrationMiddle}>
              <View style={styles.illustrationInner}>
                <SlideIcon size={64} color={colors.primary} strokeWidth={1.5} />
              </View>
            </View>
          </View>

          <View style={styles.illustrationDotTop} />
          <View style={styles.illustrationDotBottom} />
          <View style={styles.illustrationDotRight} />
        </View>

        {/* Text */}
        <View style={styles.textContainer}>
          <Text style={styles.label}>{currentSlideData.label}</Text>

          <Text style={styles.title}>{currentSlideData.title}</Text>

          <Text style={styles.description}>{currentSlideData.description}</Text>
        </View>

        {/* Pagination */}
        <View style={styles.paginationContainer}>
          <View style={styles.pagination}>
            {slides.map((slide, index) => (
              <View
                key={slide.key}
                style={[
                  styles.paginationDot,
                  index === currentSlide && styles.paginationDotActive,
                ]}
              />
            ))}
          </View>

          <Text style={styles.paginationText}>
            {t("onboarding.pagination", {
              current: currentSlide + 1,
              total: TOTAL_SLIDES,
            })}
          </Text>
        </View>
      </Animated.View>

      {/* Navigation */}
      <View style={styles.navigation}>
        {!isFirstSlide ? (
          <Pressable
            onPress={goToPreviousSlide}
            disabled={isAnimating.current}
            style={({ pressed }) => [
              styles.previousButton,
              pressed && styles.previousButtonPressed,
            ]}
          >
            <ArrowLeft size={19} color={colors.text} />

            <Text style={styles.previousButtonText}>Previous</Text>
          </Pressable>
        ) : (
          <View style={styles.previousButtonPlaceholder} />
        )}

        <Pressable
          onPress={goToNextSlide}
          style={({ pressed }) => [
            styles.nextButton,
            pressed && styles.nextButtonPressed,
          ]}
        >
          <Text style={styles.nextButtonText}>
            {isLastSlide ? t("onboarding.getStarted") : t("onboarding.next")}
          </Text>

          <View style={styles.nextButtonIcon}>
            <ArrowRight size={18} color={colors.primary} />
          </View>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
  },

  header: {
    height: 64,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  logo: {
    fontFamily: fonts.display.semibold,
    fontSize: 27,
    color: colors.primary,
    letterSpacing: -1,
  },

  skipButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
  },

  skipButtonPressed: {
    backgroundColor: colors.primaryLight,
  },

  skipText: {
    fontSize: typography.size.sm,
    fontWeight: "600",
    color: colors.textSecondary,
  },

  skipPlaceholder: {
    width: 65,
  },

  slideContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  illustrationContainer: {
    width: 250,
    height: 250,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 40,
  },

  illustrationOuter: {
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  illustrationMiddle: {
    width: 185,
    height: 185,
    borderRadius: 93,
    backgroundColor: "rgba(255,255,255,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },

  illustrationInner: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.primary,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },

  illustrationDotTop: {
    position: "absolute",
    top: 12,
    right: 35,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.success,
  },

  illustrationDotBottom: {
    position: "absolute",
    bottom: 24,
    left: 25,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: colors.warning,
  },

  illustrationDotRight: {
    position: "absolute",
    right: 8,
    bottom: 75,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },

  textContainer: {
    width: "100%",
    alignItems: "center",
  },

  label: {
    fontSize: typography.size.sm,
    fontWeight: "700",
    letterSpacing: 2,
    color: colors.primary,
    textAlign: "center",
    marginBottom: 16,
  },

  title: {
    fontFamily: fonts.display.semibold,
    fontSize: 32,
    lineHeight: 40,
    color: colors.text,
    textAlign: "center",
    marginBottom: 16,
    letterSpacing: -0.8,
  },

  description: {
    fontSize: typography.size.md,
    lineHeight: 25,
    color: colors.textSecondary,
    textAlign: "center",
    maxWidth: 320,
  },

  paginationContainer: {
    alignItems: "center",
    marginTop: 40,
    gap: 12,
  },

  pagination: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },

  paginationDotActive: {
    width: 26,
    backgroundColor: colors.primary,
  },

  paginationText: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },

  navigation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 16,
    paddingBottom: 12,
  },

  previousButton: {
    flex: 1,
    height: 58,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
  },

  previousButtonPressed: {
    backgroundColor: colors.primaryLight,
  },

  previousButtonPlaceholder: {
    flex: 1,
  },

  previousButtonText: {
    fontSize: typography.size.md,
    fontWeight: "600",
    color: colors.text,
  },

  nextButton: {
    flex: 2,
    height: 58,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.primary,
    borderRadius: 18,
    paddingHorizontal: 18,
  },

  nextButtonPressed: {
    backgroundColor: colors.primaryDark,
    transform: [{ scale: 0.98 }],
  },

  nextButtonText: {
    fontSize: typography.size.md,
    fontWeight: "700",
    color: colors.surface,
  },

  nextButtonIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
});
