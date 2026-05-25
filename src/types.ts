export type AnimType = "timing" | "spring" | "delay";

export type UseAnimationProps<T> = {
  trigger: T;
  animations: AnimProps<T>;
  onComplete?: () => void;
  onAnimationStart?: (key: string) => void;
  onAnimationEnd?: (key: string) => void;
  animateOnMount?: boolean;
};

export type SpringConfig = {
  damping?: number;
  stiffness?: number;
  mass?: number;
  overshootClamping?: boolean;
  /** @deprecated Reanimated v3 only — removed in v4. Use `energyThreshold` instead. */
  restDisplacementThreshold?: number;
  /** @deprecated Reanimated v3 only — removed in v4. Use `energyThreshold` instead. */
  restSpeedThreshold?: number;
  /** Reanimated v4 only. Ignored on v3. Replaces the rest*Threshold pair. */
  energyThreshold?: number;
};

export type TimingConfig = {
  duration?: number;
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  easing?: any;
};

export type Keyframe = {
  value: number;
  duration?: number;
  /**
   * @deprecated Never honored at runtime. Will be removed in v0.3.0.
   * Use a separate `delay` on the parent AnimConfig instead.
   */
  delay?: number;
};

// biome-ignore lint/suspicious/noExplicitAny: <explanation>
export type AnimConfig<T = any> = {
  initial?: number;
  to?: number | ((trigger: T) => number);
  type?: AnimType;
  duration?: number;
  delay?: number;
  
  enter?: Omit<AnimConfig<T>, "initial" | "to" | "enter" | "exit">;
  exit?: Omit<AnimConfig<T>, "initial" | "to" | "enter" | "exit">;
  config?: SpringConfig | TimingConfig;
  sequence?: (number | Keyframe)[];
  repeat?: { count: number; reverse?: boolean };
};

export type SupportedAnimKeys =
  | "opacity"
  | "translateX"
  | "translateY"
  | "scale"
  | "scaleX"
  | "scaleY"
  | "rotate";

// biome-ignore lint/suspicious/noExplicitAny: <explanation>
export type AnimProps<T = any> = Partial<
  Record<SupportedAnimKeys, AnimConfig<T>>
>;

export type AnimationState = {
  isRunning: boolean;
  completedAnimations: Set<string>;
  totalAnimations: number;
};