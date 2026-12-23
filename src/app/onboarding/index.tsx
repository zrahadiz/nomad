import { useRouter } from "expo-router";
import {
  ArrowLeft,
  ArrowRight,
  ChartPie,
  Globe,
  ReceiptText,
  Wallet,
  type LucideIcon,
} from "lucide-react-native";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { useTranslation } from "react-i18next";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  colors,
  fonts,
  radius,
  shadow,
  typography,
  workspaceAccents,
  type WorkspaceAccent,
} from "@/constants/theme";

const TOTAL_SLIDES = 4;
const H_PADDING = 24;
const SEGMENT_GAP = 6;

// Each slide borrows one of the workspace accents, so the first thing a new
// user sees is the idea that every workspace has its own color.
const accentFor = (key: string): WorkspaceAccent =>
  workspaceAccents.find((item) => item.key === key) ?? workspaceAccents[0];

type Slide = {
  key: string;
  icon: LucideIcon;
  accent: WorkspaceAccent;
  chips: [string, string]; // currency symbols floating around the illustration
  label: string;
  title: string;
  description: string;
};

export default function OnboardingScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();

  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);

  const scrollRef = useRef<ComponentRef<typeof Animated.ScrollView>>(null);

  // Animated values: scroll position (drives everything), looping ambient
  // motion, and the one-time entrance.
  const scrollX = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const entrance = useRef(new Animated.Value(0)).current;

  const slides: Slide[] = [
    {
      key: "welcome",
      icon: Wallet,
      accent: accentFor("forest"),
      chips: ["Rp", "€"],
      label: t("onboarding.slides.welcome.label"),
      title: t("onboarding.slides.welcome.title"),
      description: t("onboarding.slides.welcome.description"),
    },
    {
      key: "accounts",
      icon: ReceiptText,
      accent: accentFor("ocean"),
      chips: ["฿", "$"],
      label: t("onboarding.slides.accounts.label"),
      title: t("onboarding.slides.accounts.title"),
      description: t("onboarding.slides.accounts.description"),
    },
    {
      key: "budget",
      icon: ChartPie,
      accent: accentFor("saffron"),
      chips: ["%", "¥"],
      label: t("onboarding.slides.budget.label"),
      title: t("onboarding.slides.budget.title"),
      description: t("onboarding.slides.budget.description"),
    },
    {
      key: "currency",
      icon: Globe,
      accent: accentFor("terracotta"),
      chips: ["£", "RM"],
      label: t("onboarding.slides.currency.label"),
      title: t("onboarding.slides.currency.title"),
      description: t("onboarding.slides.currency.description"),
    },
  ];

  const isFirstSlide = index === 0;
  const isLastSlide = index === TOTAL_SLIDES - 1;

  // Ambient loops + entrance (skipped when the user prefers reduced motion).
  useEffect(() => {
    let cancelled = false;
    let spinAnimation: Animated.CompositeAnimation | undefined;
    let bobAnimation: Animated.CompositeAnimation | undefined;

    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled) return;

      if (reduceMotion) {
        entrance.setValue(1);
        return;
      }

      Animated.timing(entrance, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }).start();

      spinAnimation = Animated.loop(
        Animated.timing(spin, {
          toValue: 1,
          duration: 30000,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== "web",
        }),
      );

      bobAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(bob, {
            toValue: 1,
            duration: 2600,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.timing(bob, {
            toValue: 0,
            duration: 2600,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== "web",
          }),
        ]),
      );

      spinAnimation.start();
      bobAnimation.start();
    });

    return () => {
      cancelled = true;
      spinAnimation?.stop();
      bobAnimation?.stop();
    };
  }, [bob, entrance, spin]);

  const goToLogin = () => {
    router.replace("/sign-in");
  };

  const scrollToIndex = (next: number) => {
    if (next < 0 || next >= TOTAL_SLIDES) return;

    scrollRef.current?.scrollTo({ x: next * width, animated: true });
  };

  const goToNext = () => {
    if (indexRef.current >= TOTAL_SLIDES - 1) {
      goToLogin();
      return;
    }

    scrollToIndex(indexRef.current + 1);
  };

  const goToPrevious = () => {
    scrollToIndex(indexRef.current - 1);
  };

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    {
      useNativeDriver: Platform.OS !== "web",
      listener: (event: { nativeEvent: { contentOffset: { x: number } } }) => {
        const next = Math.round(event.nativeEvent.contentOffset.x / width);

        if (next !== indexRef.current) {
          indexRef.current = next;
          setIndex(next);
        }
      },
    },
  );

  // Illustration size adapts to small screens.
  const illustrationSize = Math.min(width - 80, height * 0.34, 300);

  // Segmented progress bar.
  const segmentWidth =
    (width - H_PADDING * 2 - SEGMENT_GAP * (TOTAL_SLIDES - 1)) / TOTAL_SLIDES;

  const accentColors = slides.map((slide) => slide.accent.accent);
  const lightColors = slides.map((slide) => slide.accent.accentLight);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Background wash: the tint follows the slide you are swiping to */}
      <View style={styles.blobTop} pointerEvents="none">
        <ColorCrossfade colors={lightColors} scrollX={scrollX} width={width} />
      </View>
      <View style={styles.blobBottom} pointerEvents="none">
        <ColorCrossfade colors={lightColors} scrollX={scrollX} width={width} />
      </View>

      <Animated.View
        style={[
          styles.flex,
          {
            opacity: entrance,
            transform: [
              {
                translateY: entrance.interpolate({
                  inputRange: [0, 1],
                  outputRange: [18, 0],
                }),
              },
            ],
          },
        ]}
      >
        {/* Header: logo turns into a back button after the first slide */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Animated.Text
              style={[
                styles.logo,
                {
                  opacity: scrollX.interpolate({
                    inputRange: [0, width * 0.6],
                    outputRange: [1, 0],
                    extrapolate: "clamp",
                  }),
                },
              ]}
            >
              nomad
            </Animated.Text>

            <Animated.View
              style={[
                styles.backWrapper,
                {
                  opacity: scrollX.interpolate({
                    inputRange: [width * 0.4, width],
                    outputRange: [0, 1],
                    extrapolate: "clamp",
                  }),
                },
              ]}
              pointerEvents={isFirstSlide ? "none" : "auto"}
            >
              <Pressable
                onPress={goToPrevious}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t("onboarding.previous", {
                  defaultValue: "Previous",
                })}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && styles.backButtonPressed,
                ]}
              >
                <ArrowLeft size={20} color={colors.text} />
              </Pressable>
            </Animated.View>
          </View>

          <Animated.View
            style={{
              opacity: scrollX.interpolate({
                inputRange: [
                  width * (TOTAL_SLIDES - 2),
                  width * (TOTAL_SLIDES - 1),
                ],
                outputRange: [1, 0],
                extrapolate: "clamp",
              }),
            }}
            pointerEvents={isLastSlide ? "none" : "auto"}
          >
            <Pressable
              onPress={goToLogin}
              hitSlop={12}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.skipButton,
                pressed && styles.skipButtonPressed,
              ]}
            >
              <Text style={styles.skipText}>{t("onboarding.skip")}</Text>
              <ArrowRight size={15} color={colors.textSecondary} />
            </Pressable>
          </Animated.View>
        </View>

        {/* Progress: each segment fills as you swipe into its slide */}
        <View style={styles.segments}>
          {slides.map((slide, i) => (
            <View
              key={slide.key}
              style={[styles.segmentTrack, { width: segmentWidth }]}
            >
              <Animated.View
                style={[
                  styles.segmentFill,
                  {
                    width: segmentWidth,
                    backgroundColor: slide.accent.accent,
                    transform: [
                      {
                        translateX: scrollX.interpolate({
                          inputRange: [(i - 1) * width, i * width],
                          outputRange: [-segmentWidth, 0],
                          extrapolate: "clamp",
                        }),
                      },
                    ],
                  },
                ]}
              />
            </View>
          ))}
        </View>

        {/* Slides: a real paged scroll view, so swiping follows the finger */}
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          bounces={false}
          overScrollMode="never"
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          style={styles.flex}
        >
          {slides.map((slide, i) => (
            <SlidePage
              key={slide.key}
              slide={slide}
              index={i}
              width={width}
              scrollX={scrollX}
              spin={spin}
              bob={bob}
              size={illustrationSize}
            />
          ))}
        </Animated.ScrollView>

        {/* Bottom: page count + main action */}
        <View style={styles.bottom}>
          <Text style={styles.paginationText}>
            {t("onboarding.pagination", {
              current: index + 1,
              total: TOTAL_SLIDES,
            })}
          </Text>

          <Pressable
            onPress={goToNext}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.nextButton,
              pressed && styles.nextButtonPressed,
            ]}
          >
            <ColorCrossfade
              colors={accentColors}
              scrollX={scrollX}
              width={width}
            />

            <View style={styles.nextButtonContent}>
              {/* Same width as the arrow circle, keeps the label centered */}
              <View style={styles.nextButtonSpacer} />

              <View style={styles.nextLabelStack}>
                <Animated.Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[
                    styles.nextButtonText,
                    {
                      opacity: scrollX.interpolate({
                        inputRange: [
                          width * (TOTAL_SLIDES - 2),
                          width * (TOTAL_SLIDES - 1),
                        ],
                        outputRange: [1, 0],
                        extrapolate: "clamp",
                      }),
                    },
                  ]}
                >
                  {t("onboarding.next")}
                </Animated.Text>

                <Animated.Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[
                    styles.nextButtonText,
                    styles.nextLabelOverlay,
                    {
                      opacity: scrollX.interpolate({
                        inputRange: [
                          width * (TOTAL_SLIDES - 2),
                          width * (TOTAL_SLIDES - 1),
                        ],
                        outputRange: [0, 1],
                        extrapolate: "clamp",
                      }),
                    },
                  ]}
                >
                  {t("onboarding.getStarted")}
                </Animated.Text>
              </View>

              <View style={styles.nextButtonIcon}>
                <ArrowRight size={18} color={colors.surface} />
              </View>
            </View>
          </Pressable>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

/* -------------------------------------------------------------------------- */
/* One slide: illustration + text, with parallax tied to the scroll position   */
/* -------------------------------------------------------------------------- */

function SlidePage({
  slide,
  index,
  width,
  scrollX,
  spin,
  bob,
  size,
}: {
  slide: Slide;
  index: number;
  width: number;
  scrollX: Animated.Value;
  spin: Animated.Value;
  bob: Animated.Value;
  size: number;
}) {
  const Icon = slide.icon;
  const { accent } = slide;

  const at = (offset: number) => (index + offset) * width;

  // Illustration moves slower than the page (sits "behind"), text moves faster.
  const illustrationShift = scrollX.interpolate({
    inputRange: [at(-1), at(0), at(1)],
    outputRange: [-width * 0.22, 0, width * 0.22],
  });

  const illustrationScale = scrollX.interpolate({
    inputRange: [at(-1), at(0), at(1)],
    outputRange: [0.8, 1, 0.8],
    extrapolate: "clamp",
  });

  const cardTilt = scrollX.interpolate({
    inputRange: [at(-1), at(0), at(1)],
    outputRange: ["-24deg", "-6deg", "12deg"],
  });

  const textShift = scrollX.interpolate({
    inputRange: [at(-1), at(0), at(1)],
    outputRange: [width * 0.16, 0, -width * 0.16],
  });

  const textOpacity = scrollX.interpolate({
    inputRange: [at(-0.7), at(0), at(0.7)],
    outputRange: [0, 1, 0],
    extrapolate: "clamp",
  });

  const ringRotation = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const blobSize = size * 0.82;
  const cardSize = size * 0.5;

  return (
    <View style={[styles.page, { width }]}>
      <Animated.View
        style={[
          styles.illustration,
          {
            width: size,
            height: size,
            transform: [
              { translateX: illustrationShift },
              { scale: illustrationScale },
            ],
          },
        ]}
      >
        {/* Soft color disc */}
        <View
          style={[
            styles.blob,
            {
              width: blobSize,
              height: blobSize,
              borderRadius: blobSize / 2,
              backgroundColor: accent.accentLight,
            },
          ]}
        />

        {/* Slowly rotating dashed ring with a small satellite */}
        <Animated.View
          style={[
            styles.ring,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: accent.accent,
              transform: [{ rotate: ringRotation }],
            },
          ]}
        >
          <View
            style={[styles.satellite, { backgroundColor: accent.accent }]}
          />
        </Animated.View>

        {/* Main card, tilts as you swipe */}
        <Animated.View
          style={[
            styles.card,
            {
              width: cardSize,
              height: cardSize,
              borderRadius: cardSize * 0.26,
              shadowColor: accent.accentDark,
              transform: [{ rotate: cardTilt }],
            },
          ]}
        >
          <Icon
            size={cardSize * 0.42}
            color={accent.accent}
            strokeWidth={1.6}
          />
        </Animated.View>

        {/* Floating currency chips */}
        <Animated.View
          style={[
            styles.chip,
            {
              top: size * 0.1,
              left: size * 0.04,
              transform: [
                {
                  translateY: bob.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -9],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={[styles.chipText, { color: accent.accentDark }]}>
            {slide.chips[0]}
          </Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.chip,
            {
              bottom: size * 0.12,
              right: size * 0.02,
              transform: [
                {
                  translateY: bob.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-6, 6],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={[styles.chipText, { color: accent.accentDark }]}>
            {slide.chips[1]}
          </Text>
        </Animated.View>
      </Animated.View>

      <Animated.View
        style={[
          styles.textContainer,
          { opacity: textOpacity, transform: [{ translateX: textShift }] },
        ]}
      >
        <View style={styles.labelRow}>
          <View
            style={[styles.labelDash, { backgroundColor: accent.accent }]}
          />
          <Text style={[styles.label, { color: accent.accentDark }]}>
            {slide.label}
          </Text>
          <View
            style={[styles.labelDash, { backgroundColor: accent.accent }]}
          />
        </View>

        <Text style={styles.title}>{slide.title}</Text>

        <Text style={styles.description}>{slide.description}</Text>
      </Animated.View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Cross-fades between per-slide colors using only native-driven opacity       */
/* -------------------------------------------------------------------------- */

function ColorCrossfade({
  colors: layerColors,
  scrollX,
  width,
}: {
  colors: string[];
  scrollX: Animated.Value;
  width: number;
}) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {layerColors.map((color, i) => (
        <Animated.View
          key={`${color}-${i}`}
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: color,
              opacity: scrollX.interpolate({
                inputRange: [(i - 1) * width, i * width, (i + 1) * width],
                outputRange: [0, 1, 0],
                extrapolate: "clamp",
              }),
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  flex: {
    flex: 1,
  },

  /* Background wash */
  blobTop: {
    position: "absolute",
    top: -150,
    right: -130,
    width: 380,
    height: 380,
    borderRadius: 190,
    overflow: "hidden",
    opacity: 0.85,
  },

  blobBottom: {
    position: "absolute",
    bottom: -110,
    left: -120,
    width: 260,
    height: 260,
    borderRadius: 130,
    overflow: "hidden",
    opacity: 0.5,
  },

  /* Header */
  header: {
    height: 64,
    paddingHorizontal: H_PADDING,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  headerLeft: {
    width: 110,
    height: 44,
    justifyContent: "center",
  },

  logo: {
    fontFamily: fonts.display.semibold,
    fontSize: 27,
    color: colors.primary,
    letterSpacing: -1,
  },

  backWrapper: {
    position: "absolute",
    left: 0,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  backButtonPressed: {
    backgroundColor: colors.sand,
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
    backgroundColor: colors.sand,
  },

  skipText: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    color: colors.textSecondary,
  },

  /* Progress segments */
  segments: {
    flexDirection: "row",
    gap: SEGMENT_GAP,
    paddingHorizontal: H_PADDING,
    marginTop: 4,
  },

  segmentTrack: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    backgroundColor: colors.sandDark,
  },

  segmentFill: {
    height: 4,
    borderRadius: 2,
  },

  /* Slide */
  page: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: H_PADDING,
  },

  illustration: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 36,
  },

  blob: {
    position: "absolute",
  },

  ring: {
    position: "absolute",
    borderWidth: 1.5,
    borderStyle: "dashed",
    opacity: 0.4,
    alignItems: "center",
  },

  satellite: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: -7,
  },

  card: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 22,
    elevation: 8,
  },

  chip: {
    position: "absolute",
    minWidth: 46,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },

  chipText: {
    fontSize: typography.size.sm,
    fontFamily: fonts.display.bold,
  },

  textContainer: {
    width: "100%",
    alignItems: "center",
  },

  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },

  labelDash: {
    width: 16,
    height: 2,
    borderRadius: 1,
    opacity: 0.6,
  },

  label: {
    fontSize: typography.size.caption,
    fontFamily: fonts.body.bold,
    letterSpacing: 2,
    textAlign: "center",
  },

  title: {
    fontFamily: fonts.display.bold,
    fontSize: 34,
    lineHeight: 41,
    color: colors.text,
    textAlign: "center",
    marginBottom: 14,
    letterSpacing: -0.8,
  },

  description: {
    fontSize: typography.size.md,
    lineHeight: 25,
    color: colors.textSecondary,
    textAlign: "center",
    maxWidth: 330,
  },

  /* Bottom */
  bottom: {
    paddingHorizontal: H_PADDING,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 14,
  },

  paginationText: {
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
    color: colors.textSecondary,
    textAlign: "center",
  },

  nextButton: {
    height: 60,
    borderRadius: 20,
    overflow: "hidden",
    justifyContent: "center",
  },

  nextButtonPressed: {
    transform: [{ scale: 0.98 }],
  },

  nextButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    gap: 12,
  },

  nextButtonSpacer: {
    width: 30,
  },

  // Takes all the space between the spacer and the arrow, so long labels
  // ("Mulai sekarang") stay on one line.
  nextLabelStack: {
    flex: 1,
    justifyContent: "center",
  },

  nextLabelOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
  },

  nextButtonText: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.bold,
    color: colors.surface,
    textAlign: "center",
  },

  nextButtonIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.22)",
  },
});
