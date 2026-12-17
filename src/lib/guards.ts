export function isDefined<T>(
  value: T | null | undefined | false | "",
): value is T {
  return Boolean(value);
}
