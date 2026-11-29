export function liveLabels<Key extends PropertyKey, Target extends object>(
  target: Target,
  keys: readonly Key[],
  label: (key: Key) => string,
): Readonly<Target & Record<Key, string>> {
  keys.forEach((key) => Object.defineProperty(target, key, { get: () => label(key), enumerable: true }));
  return Object.freeze(target) as Target & Record<Key, string>;
}
