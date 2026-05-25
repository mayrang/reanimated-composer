import { deepMergeAnimConfig } from '../src/utils/deepMergeAnimConfig';

describe('deepMergeAnimConfig', () => {
  it('returns base when override is undefined', () => {
    const base = { duration: 300, config: { damping: 12 } };
    expect(deepMergeAnimConfig(base, undefined)).toEqual(base);
  });

  it('returns override fields layered over base', () => {
    const base = { duration: 300, type: 'timing' as const };
    const override = { duration: 500 };
    expect(deepMergeAnimConfig(base, override)).toEqual({ duration: 500, type: 'timing' });
  });

  it('deep-merges the nested config object instead of replacing it', () => {
    const base = { config: { damping: 12, stiffness: 200 } };
    const override = { config: { damping: 20 } };
    expect(deepMergeAnimConfig(base, override)).toEqual({
      config: { damping: 20, stiffness: 200 },
    });
  });

  it('deep-merges the nested repeat object instead of replacing it', () => {
    const base = { repeat: { count: 3, reverse: true } };
    const override = { repeat: { count: 5 } };
    expect(deepMergeAnimConfig(base, override)).toEqual({
      repeat: { count: 5, reverse: true },
    });
  });

  it('does not mutate inputs', () => {
    const base = { config: { damping: 12 } };
    const override = { config: { stiffness: 200 } };
    deepMergeAnimConfig(base, override);
    expect(base).toEqual({ config: { damping: 12 } });
    expect(override).toEqual({ config: { stiffness: 200 } });
  });

  it('preserves base.config when override.config is absent', () => {
    const base = { config: { damping: 12, stiffness: 200 } };
    const override = { duration: 500 };
    expect(deepMergeAnimConfig(base, override)).toEqual({
      duration: 500,
      config: { damping: 12, stiffness: 200 },
    });
  });

  it('uses override.config when base.config is absent', () => {
    const base = { duration: 300 };
    const override = { config: { damping: 20 } };
    expect(deepMergeAnimConfig(base, override)).toEqual({
      duration: 300,
      config: { damping: 20 },
    });
  });

  it('deep-merges config and repeat simultaneously', () => {
    const base = {
      config: { damping: 12, stiffness: 200 },
      repeat: { count: 3, reverse: true },
    };
    const override = {
      config: { damping: 20 },
      repeat: { count: 5 },
    };
    expect(deepMergeAnimConfig(base, override)).toEqual({
      config: { damping: 20, stiffness: 200 },
      repeat: { count: 5, reverse: true },
    });
  });
});
