/**
 * Lightweight, dependency-free sanitizer for user-generated text fields
 * (profile bio, display name, comments, etc.) — see issue #274.
 *
 * Strips HTML tags entirely rather than escaping them, so the resulting
 * string is safe to store and to render as plain text anywhere in the
 * app (including any future `dangerouslySetInnerHTML` usage), not just
 * inside JSX text nodes that React already auto-escapes.
 */
export function sanitizeUserInput(value: string): string {
  if (!value) return value;

  return value
    // Drop script/style blocks and their contents outright.
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    // Strip all remaining HTML tags. Once tags are gone, leftover text such
    // as `onclick=` or `javascript:` cannot form markup in a text node, and
    // stripping it only mangled ordinary prose (#719).
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .trim();
}
