// hooks/use-animated-color.ts
import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

/**
 * Returns an animated color that glides from the previous color to the new one
 * whenever `color` changes. Use it as the backgroundColor of an <Animated.View>.
 */
export function useAnimatedColor(color: string, duration = 420) {
  const progress = useRef(new Animated.Value(1)).current;
  const pair = useRef({ from: color, to: color });
  const pending = useRef(false);

  if (pair.current.to !== color) {
    pair.current = { from: pair.current.to, to: color };
    pending.current = true;
    progress.setValue(0);
  }

  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;

    const animation = Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // colors can't use the native driver
    });

    animation.start();

    return () => animation.stop();
  }, [color, duration, progress]);

  return progress.interpolate({
    inputRange: [0, 1],
    outputRange: [pair.current.from, pair.current.to],
  });
}
