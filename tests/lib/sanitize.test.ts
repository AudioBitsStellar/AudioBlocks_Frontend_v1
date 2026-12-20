import { describe, it, expect } from 'vitest';
import { sanitizeUserInput } from '@/lib/sanitize';

describe('sanitizeUserInput', () => {
  describe('plain text', () => {
    it.each([
      'Great track!',
      'Tom & Jerry',
      'Producer | online = always',
      'onboarding = true',
      "I love javascript: it's fun",
      '2 < 3 and 4 > 1',
    ])('preserves %s', (text) => {
      expect(sanitizeUserInput(text)).toBe(text);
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
      expect(sanitizeUserInput('<style>body { margin: 0; }</style >Hi')).toBe('Hi');
      expect(sanitizeUserInput('<style-guide>Intro</style-guide><style>body {}</style>')).toBe(
        'Intro'
      );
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
