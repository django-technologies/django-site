import { describe, expect, it } from 'vitest';
import { listPt, plural } from './format';

describe('concordância', () => {
  it('usa singular apenas para 1', () => {
    expect(plural(1, 'caso', 'casos')).toBe('1 caso');
    expect(plural(0, 'caso', 'casos')).toBe('0 casos');
    expect(plural(1284, 'notícia', 'notícias')).toBe('1.284 notícias');
  });
  it('enumera listas em português', () => {
    expect(listPt([])).toBe('');
    expect(listPt(['a'])).toBe('a');
    expect(listPt(['a', 'b'])).toBe('a e b');
    expect(listPt(['a', 'b', 'c'])).toBe('a, b e c');
  });
});
