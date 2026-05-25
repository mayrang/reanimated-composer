import { renderHook } from '@testing-library/react-native';
import { useAnimation, __resetPauseDeprecationWarned } from '../src/hooks/use-animation';
import * as Reanimated from 'react-native-reanimated';
import { UseAnimationProps } from '../src/types';
import { __resetReanimatedMocks } from './__mocks__/reanimated';

jest.mock('react-native-reanimated', () => require('./__mocks__/reanimated'));
jest.useFakeTimers();

describe('useAnimation', () => {
  beforeEach(() => {
    __resetReanimatedMocks();
    __resetPauseDeprecationWarned();
  });

  it('should call withTiming by default when trigger changes', () => {
    const initialProps:UseAnimationProps<boolean> = {
      trigger: false,
      animations: {
        opacity: { initial: 0, to: (trigger: boolean) => (trigger ? 1 : 0) },
      },
    };

    const { rerender } = renderHook((props:UseAnimationProps<boolean>) => useAnimation(props), {
      initialProps,
    });
    rerender({ ...initialProps, trigger: true });

    expect(Reanimated.withTiming).toHaveBeenCalledWith(1, expect.any(Object), expect.anything());
    expect(Reanimated.withSpring).not.toHaveBeenCalled();
  });

  it('should call withSpring when type is "spring"', () => {
    const initialProps:UseAnimationProps<boolean> = {
      trigger: false,
      animations: {
        scale: { initial: 1, to: 1.5, type: 'spring' as const },
      },
    };

    const { rerender } = renderHook((props:UseAnimationProps<boolean>) => useAnimation(props), {
      initialProps,
    });
    rerender({ ...initialProps, trigger: true });

    expect(Reanimated.withSpring).toHaveBeenCalledWith(1.5, undefined, expect.anything());
    expect(Reanimated.withTiming).not.toHaveBeenCalled();
  });

  it('calls onComplete via reanimated callback (no timer dependency)', () => {
    const onComplete = jest.fn();
    const props: UseAnimationProps<boolean> = {
      trigger: false,
      animations: {
        opacity: { initial: 0, to: 1, duration: 500 },
      },
      onComplete,
    };

    const { rerender } = renderHook(
      (p: UseAnimationProps<boolean>) => useAnimation(p),
      { initialProps: props }
    );
    rerender({ ...props, trigger: true });

    // No jest.advanceTimersByTime needed — the mock's withTiming invokes the
    // completion callback synchronously when called.
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does not call onComplete when reanimated reports finished=false (cancelled)', () => {
    (Reanimated.withTiming as jest.Mock).mockImplementationOnce(
      (toValue: number, _cfg?: unknown, cb?: (finished?: boolean) => void) => {
        cb?.(false);
        return toValue;
      }
    );

    const onComplete = jest.fn();
    const props: UseAnimationProps<boolean> = {
      trigger: false,
      animations: { opacity: { initial: 0, to: 1, duration: 500 } },
      onComplete,
    };

    const { rerender } = renderHook(
      (p: UseAnimationProps<boolean>) => useAnimation(p),
      { initialProps: props }
    );
    rerender({ ...props, trigger: true });

    expect(onComplete).not.toHaveBeenCalled();
  });

  it('attaches completion callback to withRepeat (finite count)', () => {
    const onComplete = jest.fn();
    const props: UseAnimationProps<boolean> = {
      trigger: false,
      animations: {
        opacity: {
          initial: 0,
          to: 1,
          duration: 200,
          repeat: { count: 3, reverse: true },
        },
      },
      onComplete,
    };

    const { rerender } = renderHook(
      (p: UseAnimationProps<boolean>) => useAnimation(p),
      { initialProps: props }
    );
    rerender({ ...props, trigger: true });

    expect(Reanimated.withRepeat).toHaveBeenCalledWith(
      expect.anything(),
      3,
      true,
      expect.any(Function)
    );
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('immediately fires onComplete once when repeat count is -1 (infinite)', () => {
    const onComplete = jest.fn();
    const props: UseAnimationProps<boolean> = {
      trigger: false,
      animations: {
        opacity: {
          initial: 0,
          to: 1,
          duration: 200,
          repeat: { count: -1 },
        },
      },
      onComplete,
    };

    const { rerender } = renderHook(
      (p: UseAnimationProps<boolean>) => useAnimation(p),
      { initialProps: props }
    );
    rerender({ ...props, trigger: true });

    // Reanimated never fires the callback for infinite repeats, so useAnimation
    // calls handleAnimationComplete immediately on the JS side to preserve the
    // pre-v0.2.0 behavior where onComplete still fires once.
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Verify withRepeat was called with count=-1 and WITHOUT a 4th callback arg
    // (we don't attach onDone for infinite repeats since it would never fire).
    const call = (Reanimated.withRepeat as jest.Mock).mock.calls.find((c) => c[1] === -1);
    expect(call).toBeDefined();
    expect(call?.[3]).toBeUndefined();
  });

  it('should use enter and exit configurations for bidirectional animations', () => {
    const initialProps: UseAnimationProps<boolean> = {
      trigger: false,
      animations: {
        opacity: {
          initial: 0,
          to: 1,
          duration: 999,
          enter: { type: 'spring' as const },
          exit: { duration: 500 },
        },
      },
    };

    const { rerender } = renderHook((props:UseAnimationProps<boolean>) => useAnimation(props), {
      initialProps,
    });

    rerender({ ...initialProps, trigger: true });

    expect(Reanimated.withSpring).toHaveBeenCalledWith(1, undefined, expect.anything());
    expect(Reanimated.withTiming).not.toHaveBeenCalled();

    (Reanimated.withSpring as jest.Mock).mockClear();

    rerender({ ...initialProps, trigger: false });

    expect(Reanimated.withTiming).toHaveBeenCalledWith(0, { duration: 500 }, expect.anything());
    expect(Reanimated.withSpring).not.toHaveBeenCalled();
  });

  it('deep-merges enter.config with baseConfig.config (preserves base fields)', () => {
    const initialProps: UseAnimationProps<boolean> = {
      trigger: false,
      animations: {
        scale: {
          initial: 0.5,
          to: 1,
          type: 'spring' as const,
          config: { damping: 12, stiffness: 200 },
          enter: { config: { damping: 20 } },
        },
      },
    };

    const { rerender } = renderHook(
      (props: UseAnimationProps<boolean>) => useAnimation(props),
      { initialProps }
    );
    rerender({ ...initialProps, trigger: true });

    const call = (Reanimated.withSpring as jest.Mock).mock.calls[0];
    expect(call[0]).toBe(1);
    expect(call[1]).toMatchObject({ damping: 20, stiffness: 200 });
  });

  it('should run animation on mount when animateOnMount is true', () => {
    const props: UseAnimationProps<boolean> = {
      trigger: false,
      animateOnMount: true,
      animations: {
        opacity: {
          initial: 0,
          to: 1,
          exit: { duration: 500 },
        },
      },
    };

    renderHook(() => useAnimation(props));

    expect(Reanimated.withTiming).toHaveBeenCalledWith(0, { duration: 500 }, expect.anything());
  });

  it('exposes stop() that cancels all shared value animations', () => {
    const { result } = renderHook(() =>
      useAnimation({
        trigger: false,
        animations: { opacity: { initial: 0, to: 1 } },
      } as UseAnimationProps<boolean>)
    );

    result.current.stop();

    // 7 shared values: opacity, translateX, translateY, scale, scaleX, scaleY, rotate
    expect(Reanimated.cancelAnimation).toHaveBeenCalledTimes(7);
  });

  describe('pause() deprecation', () => {
    let warn: jest.SpyInstance;

    beforeEach(() => {
      warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      warn.mockRestore();
    });

    it('pause() still works but emits a deprecation warning exactly once', () => {
      const { result } = renderHook(() =>
        useAnimation({
          trigger: false,
          animations: { opacity: { initial: 0, to: 1 } },
        } as UseAnimationProps<boolean>)
      );

      result.current.pause();
      result.current.pause();

      // 7 shared values × 2 pause() calls = 14 cancelAnimation calls
      expect(Reanimated.cancelAnimation).toHaveBeenCalledTimes(14);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toMatch(/pause.*deprecated.*stop/i);
    });
  });

  it('sequence + repeat fires onComplete exactly once via withRepeat callback', () => {
    const onComplete = jest.fn();
    const props: UseAnimationProps<boolean> = {
      trigger: false,
      animations: {
        translateY: {
          initial: 0,
          sequence: [0, 50, 0],
          duration: 100,
          repeat: { count: 2 },
        },
      },
      onComplete,
    };

    const { rerender } = renderHook(
      (p: UseAnimationProps<boolean>) => useAnimation(p),
      { initialProps: props }
    );
    rerender({ ...props, trigger: true });

    // Callback should be attached to withRepeat (4th arg), NOT to any inner withTiming.
    expect(Reanimated.withRepeat).toHaveBeenCalledWith(
      expect.anything(),
      2,
      false,
      expect.any(Function)
    );

    // None of the inner withTiming calls should have a callback attached (3rd arg should be undefined),
    // because cfg.repeat is truthy so the inner timings pass undefined.
    const timingCalls = (Reanimated.withTiming as jest.Mock).mock.calls;
    for (const call of timingCalls) {
      expect(call[2]).toBeUndefined();
    }

    // onComplete fires exactly once.
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does not re-run animation when only animations object identity changes (inline object)', () => {
    const onAnimationStart = jest.fn();
    const baseProps = {
      trigger: true as boolean,
      onAnimationStart,
    };

    const { rerender } = renderHook(
      (p: UseAnimationProps<boolean>) => useAnimation(p),
      {
        initialProps: {
          ...baseProps,
          animations: { opacity: { initial: 0, to: 1, duration: 300 } },
        },
      }
    );

    // trigger is true on initial render, but animateOnMount defaults to false
    // so the initial mount run is skipped. We then rerender with the same trigger
    // and a fresh animations object literal (new identity, same shape) and assert
    // no animation runs — proving the effect is no longer driven by animations identity.
    // Simulate parent re-render with a NEW inline object but SAME trigger.
    const initialCallCount = onAnimationStart.mock.calls.length;

    rerender({
      ...baseProps,
      animations: { opacity: { initial: 0, to: 1, duration: 300 } }, // new identity
    });

    expect(onAnimationStart.mock.calls.length).toBe(initialCallCount);
  });
});
