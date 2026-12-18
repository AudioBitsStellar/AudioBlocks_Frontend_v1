import { describe, expect, it } from 'vitest';
import { isValidDynamicId, needsNotFound } from '../lib/route-validation';

describe('dynamic route validation', () => {
  it('accepts safe ids and rejects malformed ones', () => {
    expect(isValidDynamicId('abc-123_XYZ')).toBe(true);
    expect(isValidDynamicId('')).toBe(false);
    expect(isValidDynamicId('bad/id')).toBe(false);
    expect(isValidDynamicId(['a'])).toBe(false);
  });

  it('detects invalid ids on dynamic pages', () => {
    expect(needsNotFound('/collection/invalid-id!')).toBe(true);
    expect(needsNotFound('/artist/')).toBe(true);
    expect(needsNotFound('/release/abc_123')).toBe(false);
    expect(needsNotFound('/nonexistent-route')).toBe(false);
  });
});
