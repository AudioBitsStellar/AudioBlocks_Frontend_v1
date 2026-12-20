export function sanitizeUserInput(value: string): string {
  if (!value) return value;

  return value
    .replace(/<(script|style)(?=[\s>])[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .trim();
}
