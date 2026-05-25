import { AnimProps } from '../types';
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
      // deepMergeAnimConfig returns a wider type; cast back to the mapped type
      result[propKey] = deepMergeAnimConfig(baseValue, overrideValue) as AnimProps<T>[typeof propKey];
    } else if (overrideValue) {
      result[propKey] = overrideValue;
    }
  }
  return result;
}
