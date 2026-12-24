import { describe, it, expect } from 'vitest';
import { validateRequestInput } from './validate';

describe('validateRequestInput', () => {
  it('accepts valid input and trims title', () => {
    const res = validateRequestInput({
      title: '  Fix login bug  ',
      priority: 1,
      skill: 'api',
      effortPoints: 3,
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.data).toEqual({
      title: 'Fix login bug',
      priority: 1,
      skill: 'api',
      effortPoints: 3,
    });
  });

  it('rejects title shorter than 3 chars or longer than 120 chars', () => {
    const shortRes = validateRequestInput({
      title: 'ab',
      priority: 2,
      skill: 'ui',
      effortPoints: 1,
    });
    expect(shortRes.valid).toBe(false);
    expect(shortRes.errors.join(' ')).toContain('title');

    const longRes = validateRequestInput({
      title: 'a'.repeat(121),
      priority: 2,
      skill: 'ui',
      effortPoints: 1,
    });
    expect(longRes.valid).toBe(false);
    expect(longRes.errors.join(' ')).toContain('title');
  });

  it('rejects invalid priority, skill, and effortPoints', () => {
    const res = validateRequestInput({
      title: 'Valid title',
      priority: 9,
      skill: 'unknown',
      effortPoints: 99,
    });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBe(3);
  });

  it('rejects non-integer values for priority and effortPoints', () => {
    const res = validateRequestInput({
      title: 'Valid title',
      priority: 1.5,
      skill: 'api',
      effortPoints: 2.5,
    });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBe(2);
  });
});