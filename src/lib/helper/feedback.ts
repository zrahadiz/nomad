import { Alert } from "react-native";

export type FeedbackTone =
  | "info"
  | "success"
  | "warning"
  | "error"
  | "destructive";

export type FeedbackButton = {
  text?: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void | Promise<void>;
};

export type FeedbackAlertOptions = {
  /** Tap outside to dismiss. Defaults to true. */
  cancelable?: boolean;
  /** Icon and color. Defaults to "destructive" when a button is destructive, else "info". */
  tone?: FeedbackTone;
};

export type FeedbackToastOptions = {
  tone?: Exclude<FeedbackTone, "destructive">;
  /** In milliseconds. Defaults to 2800. */
  duration?: number;
};

export type FeedbackAlertItem = {
  id: number;
  title: string;
  message?: string;
  buttons?: FeedbackButton[];
  options?: FeedbackAlertOptions;
};

export type FeedbackToastItem = {
  id: number;
  message: string;
  options?: FeedbackToastOptions;
};

type Handlers = {
  alert: (item: Omit<FeedbackAlertItem, "id">) => void;
  toast: (item: Omit<FeedbackToastItem, "id">) => void;
};

let handlers: Handlers | null = null;

export function registerFeedbackHandlers(next: Handlers) {
  handlers = next;

  return () => {
    if (handlers === next) handlers = null;
  };
}

export const feedback = {
  alert(
    title: string,
    message?: string,
    buttons?: FeedbackButton[],
    options?: FeedbackAlertOptions,
  ) {
    if (!handlers) {
      Alert.alert(title, message, buttons, {
        cancelable: options?.cancelable,
      });
      return;
    }

    handlers.alert({ title, message, buttons, options });
  },

  /** Short, non-blocking message that disappears by itself. */
  toast(message: string, options?: FeedbackToastOptions) {
    handlers?.toast({ message, options });
  },

  /** Promise-based confirmation: `if (await feedback.confirm({...})) { ... }` */
  confirm(config: {
    title: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
    tone?: FeedbackTone;
  }): Promise<boolean> {
    return new Promise((resolve) => {
      feedback.alert(
        config.title,
        config.message,
        [
          {
            text: config.cancelLabel ?? "Cancel",
            style: "cancel",
            onPress: () => resolve(false),
          },
          {
            text: config.confirmLabel ?? "OK",
            style: config.destructive ? "destructive" : "default",
            onPress: () => resolve(true),
          },
        ],
        { tone: config.tone, cancelable: false },
      );
    });
  },
};
