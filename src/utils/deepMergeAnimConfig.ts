import { AnimConfig } from '../types';

type AnyAnimConfig = Partial<AnimConfig<unknown>>;

export function deepMergeAnimConfig<B extends AnyAnimConfig, O extends AnyAnimConfig>(
  base: B,
  override: O | undefined
): B & O {
  if (!override) return { ...base } as B & O;

  const merged: AnyAnimConfig = { ...base, ...override };

  // Only patch the merged object when both sides contribute; the spread above already
  // handles the case where only one side has config/repeat.
  if (base.config && override.config) {
    merged.config = { ...base.config, ...override.config };
  }
  if (base.repeat && override.repeat) {
    merged.repeat = { ...base.repeat, ...override.repeat };
  }

  return merged as B & O;
}
