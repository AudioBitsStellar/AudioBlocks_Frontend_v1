import { describe, it, expect } from 'vitest';
import { sanitizeUserInput } from '@/lib/sanitize';

describe('sanitizeUserInput', () => {
  describe('plain text', () => {
    it('returns ordinary text unchanged', () => {
      expect(sanitizeUserInput('Great track!')).toBe('Great track!');
      expect(sanitizeUserInput('Tom & Jerry')).toBe('Tom & Jerry');
    });

    it('does not mangle words that look like handler attributes', () => {
      expect(sanitizeUserInput('Producer | online = always')).toBe('Producer | online = always');
      expect(sanitizeUserInput('onboarding = true')).toBe('onboarding = true');
    });

    it('does not mangle prose containing "javascript:"', () => {
      expect(sanitizeUserInput("I love javascript: it's fun")).toBe("I love javascript: it's fun");
    });

    it('trims surrounding whitespace', () => {
      expect(sanitizeUserInput('  padded  ')).toBe('padded');
    });
  });

  describe('markup removal', () => {
    it('strips script blocks and their contents', () => {
      expect(sanitizeUserInput('<script>alert("xss")</script>Hello')).toBe('Hello');
      expect(sanitizeUserInput('<SCRIPT>alert(1)</SCRIPT>')).toBe('');
      expect(sanitizeUserInput('<script src="evil.js"></script>safe')).toBe('safe');
    });

    it('strips multiline script blocks', () => {
      expect(sanitizeUserInput('<script>\nvar x = 1;\n</script>ok')).toBe('ok');
    });

    it('strips style blocks and their contents', () => {
      expect(sanitizeUserInput('<style>body { display: none; }</style>Hi')).toBe('Hi');
    });

    it('strips nested tags but keeps their text', () => {
      expect(sanitizeUserInput('<div><p>Nested <strong>tags</strong></p></div>')).toBe(
        'Nested tags'
      );
    });

    it('strips tags with attributes, including event handlers', () => {
      expect(sanitizeUserInput('<img src=x onerror=alert(1)>')).toBe('');
      expect(sanitizeUserInput('<a href="javascript:alert(1)">click</a>')).toBe('click');
    });

    it('strips self-closing and unclosed tags', () => {
      expect(sanitizeUserInput('line<br/>break')).toBe('linebreak');
      expect(sanitizeUserInput('<div>hello')).toBe('hello');
    });
  });

  describe('entities and empty input', () => {
    it('leaves entities encoded', () => {
      expect(sanitizeUserInput('Tom &amp; Jerry')).toBe('Tom &amp; Jerry');
      expect(sanitizeUserInput('&lt;script&gt;')).toBe('&lt;script&gt;');
    });

    it('returns empty input as-is', () => {
      expect(sanitizeUserInput('')).toBe('');
    });
  });
});
