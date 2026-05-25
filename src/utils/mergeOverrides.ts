import { AnimConfig, AnimProps } from '../types';
import { deepMergeAnimConfig } from './deepMergeAnimConfig';

export function mergeOverrides<T>(
  base: AnimProps<T>,
  overrides: AnimProps<T>
): AnimProps<T> {
  const result: AnimProps<T> = { ...base };
  for (const key in overrides) {
    const propKey = key as keyof AnimProps<T>;
    const baseValue = result[propKey];
    const overrideValue = overrides[propKey];
    if (baseValue && overrideValue) {
      // T appears contravariantly in AnimConfig.to, so AnimConfig<T> is not
      // assignable to AnimConfig<unknown>. Cast both call-site and return-site
      // here — the deep merge is value-only and does not invoke the `to` function.
      result[propKey] = deepMergeAnimConfig(
        baseValue as Partial<AnimConfig<unknown>>,
        overrideValue as Partial<AnimConfig<unknown>>
      ) as AnimProps<T>[typeof propKey];
    } else if (overrideValue) {
      result[propKey] = overrideValue;
    }
  }
  return result;
}
