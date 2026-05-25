import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
  runOnJS,
  cancelAnimation,
  type SharedValue,
} from "react-native-reanimated";
import {
  AnimationState,
  AnimConfig,
  SpringConfig,
  SupportedAnimKeys,
  TimingConfig,
  UseAnimationProps,
} from "../types";
import { deepMergeAnimConfig } from "../utils/deepMergeAnimConfig";

export function useAnimation<T>({
  trigger,
  animations,
  onComplete,
  onAnimationStart,
  onAnimationEnd,
  animateOnMount = false,
}: UseAnimationProps<T>) {
  const isInitialMount = useRef(true);
  const animationsRef = useRef(animations);
  animationsRef.current = animations;
  const animationState = useRef<AnimationState>({
    isRunning: false,
    completedAnimations: new Set(),
    totalAnimations: 0,
  });

  const completionTimeoutsRef = useRef<Set<NodeJS.Timeout>>(new Set());

  const opacity = useSharedValue(animations.opacity?.initial ?? 1);
  const translateX = useSharedValue(animations.translateX?.initial ?? 0);
  const translateY = useSharedValue(animations.translateY?.initial ?? 0);
  const scale = useSharedValue(animations.scale?.initial ?? 1);
  const scaleX = useSharedValue(animations.scaleX?.initial ?? 1);
  const scaleY = useSharedValue(animations.scaleY?.initial ?? 1);
  const rotate = useSharedValue(animations.rotate?.initial ?? 0);

  const sharedValues: Record<SupportedAnimKeys, SharedValue<number>> = useMemo(
    () => ({
      opacity,
      translateX,
      translateY,
      scale,
      scaleX,
      scaleY,
      rotate,
    }),
    [opacity, translateX, translateY, scale, scaleX, scaleY, rotate]
  );

  // TODO(v0.3.0): Wrap onComplete / onAnimationEnd / onAnimationStart in refs so
  // inline callback identities don't churn handleAnimationComplete and runAnimation.
  // Today, the main effect captures runAnimation at the render when trigger last
  // changed; consumers passing inline callbacks may observe a stale onComplete if
  // they swap callbacks mid-flight. Acceptable for v0.2.0 — narrow edge case.
  const handleAnimationComplete = useCallback(
    (key: string) => {
      animationState.current.completedAnimations.add(key);

      if (onAnimationEnd) {
        runOnJS(onAnimationEnd)(key);
      }

      if (
        animationState.current.completedAnimations.size ===
        animationState.current.totalAnimations
      ) {
        animationState.current.isRunning = false;
        if (onComplete) {
          runOnJS(onComplete)();
        }
      }
    },
    [onComplete, onAnimationEnd]
  );

  const calculateAnimationDuration = useCallback(
    (cfg: AnimConfig<T>): number => {
      let baseDuration: number;

      if (cfg.sequence) {
        baseDuration = cfg.sequence.reduce<number>((total, frame) => {
          if (typeof frame === "number") {
            return total + (cfg.duration ?? 300);
          }
          return (
            total + (frame.duration ?? cfg.duration ?? 300) + (frame.delay ?? 0)
          );
        }, 0);
      } else {
        baseDuration = (cfg.duration ?? 300) + (cfg.delay ?? 0);
      }

      if (cfg.repeat && cfg.repeat.count !== -1) {
        return baseDuration * cfg.repeat.count;
      }

      return baseDuration;
    },
    []
  );

  const runAnimation = useCallback(
    (key: SupportedAnimKeys, cfg: AnimConfig<T>, isEnter: boolean) => {
      let target;

      if (isEnter) {
        target =
          typeof cfg.to === "function"
            ? cfg.to(trigger)
            : cfg.to ??
              (typeof trigger === "boolean"
                ? trigger
                  ? 1
                  : 0
                : Number(trigger));
      } else {
        target = cfg.initial;
      }

      if (target === undefined) {
        handleAnimationComplete(key);
        return;
      }

      let anim: any;

      if (onAnimationStart) {
        runOnJS(onAnimationStart)(key);
      }

      if (cfg.sequence) {
        const frames = cfg.sequence.map((frame) =>
          typeof frame === "number"
            ? withTiming(frame, {
                duration: cfg.duration ?? 300,
                ...(cfg.config as TimingConfig),
              })
            : withTiming(frame.value, {
                duration: frame.duration ?? cfg.duration ?? 300,
                ...(cfg.config as TimingConfig),
              })
        );
        anim = withSequence(...frames);
      } else {
        if (cfg.type === "spring") {
          anim = withSpring(target, cfg.config as SpringConfig);
        } else {
          anim = withTiming(target, {
            duration: cfg.duration ?? 300,
            ...(cfg.config as TimingConfig),
          });
        }

        if (cfg.delay) {
          anim = withDelay(cfg.delay, anim);
        }
      }

      if (cfg.repeat) {
        anim = withRepeat(anim, cfg.repeat.count, cfg.repeat.reverse ?? false);
      }

      sharedValues[key].value = anim;

      if (!cfg.repeat || cfg.repeat.count !== -1) {
        const duration = calculateAnimationDuration(cfg);
        const timeout = setTimeout(() => {
          handleAnimationComplete(key);
        }, duration);

        completionTimeoutsRef.current.add(timeout);
      } else {
        handleAnimationComplete(key);
      }
    },
    [
      trigger,
      sharedValues,
      calculateAnimationDuration,
      handleAnimationComplete,
      onAnimationStart,
    ]
  );

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      if (!animateOnMount) {
        return;
      }
    }

    completionTimeoutsRef.current.forEach(clearTimeout);
    completionTimeoutsRef.current.clear();

    const animations = animationsRef.current;
    const activeAnimations = Object.keys(animations).filter(
      (key) => animations[key as SupportedAnimKeys] !== undefined
    );

    if (activeAnimations.length === 0) return;

    animationState.current = {
      isRunning: true,
      completedAnimations: new Set(),
      totalAnimations: activeAnimations.length,
    };

    for (const key of activeAnimations) {
      const animKey = key as SupportedAnimKeys;
      const baseConfig = animations[animKey];
      if (baseConfig) {
        const isEnter = !!trigger;
        const specificConfig = isEnter ? baseConfig.enter : baseConfig.exit;
        // T appears contravariantly in AnimConfig.to, so AnimConfig<T> is not
        // assignable to AnimConfig<unknown>. Cast both call-site and return-site
        // here — the deep merge is value-only and does not invoke the `to` function.
        const finalConfig = deepMergeAnimConfig(
          baseConfig as Partial<AnimConfig<unknown>>,
          specificConfig as Partial<AnimConfig<unknown>> | undefined
        ) as AnimConfig<T>;
        runAnimation(animKey, finalConfig, isEnter);
      }
    }

    return () => {
      completionTimeoutsRef.current.forEach(clearTimeout);
      completionTimeoutsRef.current.clear();
    };
  }, [trigger, animateOnMount]);

  // TODO(v0.3.0): These deps reference the `animations` config object identity,
  // which means parent re-renders with a fresh inline `animations` literal cause
  // the worklet to re-register on every render. Decouple by tracking which keys
  // are active in a ref (or always include all keys in the style) so the worklet
  // deps become stable. Deferred — fixing now would require restructuring the
  // style-key gating and is out of scope for v0.2.0.
  const animatedStyle = useAnimatedStyle(() => {
    const style: any = {};
    const transforms: any[] = [];

    if (animations.opacity) {
      style.opacity = opacity.value;
    }
    if (animations.translateX) {
      transforms.push({ translateX: translateX.value });
    }
    if (animations.translateY) {
      transforms.push({ translateY: translateY.value });
    }
    if (animations.scale) {
      transforms.push({ scale: scale.value });
    }
    if (animations.scaleX) {
      transforms.push({ scaleX: scaleX.value });
    }
    if (animations.scaleY) {
      transforms.push({ scaleY: scaleY.value });
    }
    if (animations.rotate) {
      transforms.push({ rotate: `${rotate.value}deg` });
    }

    if (transforms.length > 0) {
      style.transform = transforms;
    }

    return style;
  }, [
    animations.opacity,
    opacity.value,
    animations.translateX,
    translateX.value,
    animations.translateY,
    translateY.value,
    animations.scale,
    scale.value,
    animations.scaleX,
    scaleX.value,
    animations.scaleY,
    scaleY.value,
    animations.rotate,
    rotate.value,
  ]);

  const reset = useCallback(() => {
    const animations = animationsRef.current;
    Object.entries(sharedValues).forEach(([key, sharedValue]) => {
      const animKey = key as SupportedAnimKeys;
      cancelAnimation(sharedValue);
      const initialValue = animations[animKey]?.initial;
      if (initialValue !== undefined) {
        sharedValue.value = initialValue;
      }
    });

    completionTimeoutsRef.current.forEach(clearTimeout);
    completionTimeoutsRef.current.clear();

    animationState.current = {
      isRunning: false,
      completedAnimations: new Set(),
      totalAnimations: 0,
    };
  }, [sharedValues]);

  const pause = useCallback(() => {
    Object.values(sharedValues).forEach((sharedValue) => {
      cancelAnimation(sharedValue);
    });
  }, [sharedValues]);

  const getAnimationState = useCallback(
    () => ({
      isRunning: animationState.current.isRunning,
      completedCount: animationState.current.completedAnimations.size,
      totalCount: animationState.current.totalAnimations,
      progress:
        animationState.current.totalAnimations > 0
          ? animationState.current.completedAnimations.size /
            animationState.current.totalAnimations
          : 0,
    }),
    []
  );

  return {
    animatedStyle,
    sharedValues,
    reset,
    pause,
    getAnimationState,
    isAnimating: animationState.current.isRunning,
  };
}
