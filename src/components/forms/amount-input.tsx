import { useEffect, useState } from "react";
import { TextInput, type TextInputProps } from "react-native";

import {
  formatAmountInput,
  normalizeAmountInput,
} from "@/lib/finance/amount-input";

type AmountInputProps = Omit<
  TextInputProps,
  "value" | "onChangeText" | "onSelectionChange" | "keyboardType"
> & {
  value: string;
  currency: string;
  onChangeText: (value: string) => void;
  allowNegative?: boolean;
};

export function AmountInput({
  value,
  currency,
  onChangeText,
  allowNegative = false,
  ...textInputProps
}: AmountInputProps) {
  const displayValue = formatAmountInput(value, currency, allowNegative);

  const [selection, setSelection] = useState({
    start: displayValue.length,
    end: displayValue.length,
  });

  function handleChangeText(text: string) {
    const normalized = normalizeAmountInput(text, currency, allowNegative);

    if (normalized === null) return;

    onChangeText(normalized);
  }

  useEffect(() => {
    setSelection({
      start: displayValue.length,
      end: displayValue.length,
    });
  }, [displayValue]);

  return (
    <TextInput
      {...textInputProps}
      value={displayValue}
      keyboardType="decimal-pad"
      onChangeText={handleChangeText}
      selection={selection}
      onSelectionChange={({ nativeEvent }) => {
        const end = displayValue.length;

        setSelection({
          start: end,
          end,
        });
      }}
    />
  );
}
