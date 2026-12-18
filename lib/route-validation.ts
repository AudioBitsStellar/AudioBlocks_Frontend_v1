const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

/** True only for dynamic route ids that can identify a real resource (#132). */
export function isValidDynamicId(raw: string | string[] | undefined): raw is string {
  return typeof raw === 'string' && ID_PATTERN.test(raw);
}

/** Routes whose invalid ids should render the custom not-found page. */
export const DYNAMIC_ROUTE_PREFIXES = ['/collection/', '/artist/', '/release/'] as const;

export function needsNotFound(pathname: string): boolean {
  const segment = pathname.split('?')[0].replace(/\/$/, '');
  const match = DYNAMIC_ROUTE_PREFIXES.find((prefix) => segment.startsWith(prefix));
  if (!match) return false;
  return !isValidDynamicId(segment.slice(match.length));
}
