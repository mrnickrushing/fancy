// Whether this copy is older than the one in the App Store. Anything that is
// not a version counts as up to date: a bad answer never locks anyone out.
export function isBehind(mine: unknown, store: unknown): boolean {
  const [a, b] = [mine, store].map((v) =>
    typeof v === 'string' && /^\d+(\.\d+){0,2}$/.test(v) ? v.split('.').map(Number) : null,
  );
  if (!a || !b) return false;
  const i = [0, 1, 2].find((n) => (a[n] ?? 0) !== (b[n] ?? 0));
  return i !== undefined && (a[i] ?? 0) < (b[i] ?? 0);
}
