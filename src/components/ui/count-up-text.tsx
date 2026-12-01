// components/ui/count-up-text.tsx
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Text, type TextProps } from "react-native";

type CountUpTextProps = Omit<TextProps, "children"> & {
  /** Target number (e.g. money in minor units). */
  value: number;
  /** Turns the animated number into the string to show, e.g. formatMoney. */
  format: (value: number) => string;
  /**
   * When this changes (e.g. the workspace id) the count restarts from 0.
   * When only `value` changes, it animates from the old value to the new one.
   */
  resetKey?: string | number | null;
  /** Duration of the count from 0, in ms. Updates between values are shorter. */
  duration?: number;
};

const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);

export function CountUpText({
  value,
  format,
  resetKey = null,
  duration = 900,
  accessibilityLabel,
  ...textProps
}: CountUpTextProps) {
  const [display, setDisplay] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const displayRef = useRef(0);
  const keyRef = useRef(resetKey);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let from = displayRef.current;

    if (keyRef.current !== resetKey) {
      keyRef.current = resetKey;
      from = 0;
    }

    const to = value;

    if (reduceMotion || from === to) {
      displayRef.current = to;
      setDisplay(to);
      return;
    }

    const total = from === 0 ? duration : Math.min(duration, 450);
    const startedAt = Date.now();
    let frame = 0;

    const tick = () => {
      const progress = Math.min(1, (Date.now() - startedAt) / total);
      const next = from + (to - from) * easeOutCubic(progress);

      displayRef.current = next;
      setDisplay(next);

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [value, resetKey, duration, reduceMotion]);

  // On the very first frame after a reset, show 0 instead of the old workspace's number.
  const shown = keyRef.current !== resetKey ? 0 : display;

  return (
    <Text
      {...textProps}
      // Screen readers always get the final amount, never the in-between numbers.
      accessibilityLabel={accessibilityLabel ?? format(value)}
    >
      {format(Math.round(shown))}
    </Text>
  );
}
