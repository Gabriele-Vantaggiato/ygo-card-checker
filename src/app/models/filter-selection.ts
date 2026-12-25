/** Alternatives inside a filter row are OR; independent rows remain AND.
 * Existing single values and URL query strings continue to work. */
export function filterChoices(value?: string): string[] {
  return [
    ...new Set(
      (value ?? '')
        .split('|')
        .map((x) => x.trim())
        .filter((x) => x && x !== 'all'),
    ),
  ];
}
export function normalizeChoices(value: string, valid: (x: string) => boolean, max = 24): string {
  return filterChoices(value).filter(valid).slice(0, max).sort().join('|');
}
export function selectedChoice(current: string | undefined, value: string): boolean {
  const values = filterChoices(current);
  return value === '' || value === 'all' ? values.length === 0 : values.includes(value);
}
export function toggleChoice(current: string | undefined, value: string): string {
  if (!value || value === 'all') return '';
  const xs = filterChoices(current);
  return (xs.includes(value) ? xs.filter((x) => x !== value) : [...xs, value]).sort().join('|');
}
export function matchChoice(
  current: string | undefined,
  predicate: (x: string) => boolean,
): boolean {
  const xs = filterChoices(current);
  return !xs.length || xs.some(predicate);
}
