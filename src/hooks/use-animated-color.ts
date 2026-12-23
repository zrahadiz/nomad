// hooks/use-animated-color.ts
import { useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";

/**
 * Returns an animated color that glides from the previous color to the new one
 * whenever `color` changes. Use it as the backgroundColor of an <Animated.View>.
 */
export function useAnimatedColor(color: string, duration = 420) {
  const targetColor = useRef(color);
  const progress = useRef<Animated.Value | null>(null);
  const [animatedColor, setAnimatedColor] = useState<
    Animated.AnimatedInterpolation<string> | string
  >(color);

  useEffect(() => {
    if (targetColor.current !== color) {
      const from = targetColor.current;
      targetColor.current = color;
      const nextProgress = new Animated.Value(0);
      progress.current = nextProgress;
      setAnimatedColor(
        nextProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [from, color],
        }),
      );
    }

    const currentProgress = progress.current;
    if (!currentProgress) return;

    const animation = Animated.timing(currentProgress, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // colors can't use the native driver
    });

    animation.start();

    return () => animation.stop();
  }, [color, duration]);

  return animatedColor;
}
