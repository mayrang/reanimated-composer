export const useSharedValue = jest.fn((initialValue: number) => ({ value: initialValue }));
export const useAnimatedStyle = jest.fn((styleFn: () => unknown) => styleFn());

// withTiming/withSpring invoke the 3rd-arg callback synchronously with finished=true.
export const withTiming = jest.fn((toValue: number, _cfg?: unknown, cb?: (finished?: boolean, current?: number) => void) => {
  cb?.(true);
  return toValue;
});
export const withSpring = jest.fn((toValue: number, _cfg?: unknown, cb?: (finished?: boolean, current?: number) => void) => {
  cb?.(true);
  return toValue;
});

// withDelay: just returns the inner animation (callback already fired inside it).
export const withDelay = jest.fn((_delay: number, animation: unknown) => animation);

// withSequence: returns the last frame (which already invoked the callback if attached).
export const withSequence = jest.fn((...frames: unknown[]) => frames[frames.length - 1]);

// withRepeat: 4th arg is the completion callback (Reanimated v3 API).
// For finite counts, invoke synchronously. For infinite (-1), do not invoke.
export const withRepeat = jest.fn(
  (animation: unknown, count: number, _reverse?: boolean, cb?: (finished?: boolean, current?: number) => void) => {
    if (count !== -1) cb?.(true);
    return animation;
  }
);

export const cancelAnimation = jest.fn();

// runOnJS: invoke wrapped function synchronously.
export const runOnJS = jest.fn((fn: (...args: unknown[]) => unknown) => fn);

export const __resetReanimatedMocks = () => {
  useSharedValue.mockClear();
  useAnimatedStyle.mockClear();
  withTiming.mockClear();
  withSpring.mockClear();
  withDelay.mockClear();
  withSequence.mockClear();
  withRepeat.mockClear();
  cancelAnimation.mockClear();
  runOnJS.mockClear();
};
