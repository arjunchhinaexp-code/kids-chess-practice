import { describe, expect, it } from 'vitest';
import { review, mastery, addDays } from '../src/engine/leitner';

describe('leitner', () => {
  it('needs correct answers on 3 different days to master', () => {
    let s = review(undefined, true, '2026-01-01');
    s = review(s, true, '2026-01-01');
    expect(s.box).toBe(1);
    expect(mastery(s)).toBe('learning');
    s = review(s, true, '2026-01-02');
    s = review(s, true, '2026-01-05');
    expect(s.box).toBe(3);
    expect(mastery(s)).toBe('mastered');
    expect(s.due).toBe('2026-01-12');
  });
  it('drops a box when wrong and is due tomorrow', () => {
    let s = review(undefined, true, '2026-01-01');
    s = review(s, false, '2026-01-02');
    expect(s.box).toBe(0);
    expect(s.due).toBe('2026-01-03');
  });
  it('adds days across months', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02');
  });
});
