import { describe, expect, it } from 'vitest';
import { applyDocs, mergeDocs, tombstone, type ProfileDoc, type SyncableState } from '../src/data/syncDoc';

const base = (over: Partial<ProfileDoc> = {}): ProfileDoc => ({
  profile: { id: 'p1', name: 'Sam', avatar: '🦁', track: 'kid', createdAt: 1, updatedAt: 1 },
  reviews: {},
  lessons: {},
  ratings: {},
  stickers: [],
  savedPuzzles: {},
  recentPuzzles: [],
  ...over,
});

describe('sync merge', () => {
  it('keeps the newest version of each record from both devices', () => {
    const ipad = base({
      reviews: { 'line:a': { box: 2, seen: 3, correct: 2, updatedAt: 10 } },
      lessons: { forks: { stars: 2, updatedAt: 5 } },
      stickers: ['🦄'],
    });
    const phone = base({
      reviews: {
        'line:a': { box: 1, seen: 1, correct: 1, updatedAt: 3 },
        'line:b': { box: 1, seen: 1, correct: 1, updatedAt: 4 },
      },
      lessons: { forks: { stars: 3, updatedAt: 9 } },
      stickers: ['🦄', '🚀'],
      profile: { id: 'p1', name: 'Sammy', avatar: '🦁', track: 'kid', createdAt: 1, updatedAt: 7 },
    });
    const m = mergeDocs(ipad, phone);
    expect(m.reviews['line:a'].box).toBe(2);
    expect(m.reviews['line:b']).toBeTruthy();
    expect(m.lessons.forks.stars).toBe(3);
    expect(m.stickers).toEqual(['🦄', '🚀']);
    expect(m.profile.name).toBe('Sammy');
    expect(mergeDocs(phone, ipad)).toEqual(m);
  });
  it('deletions win and remove the profile locally', () => {
    const m = mergeDocs(base(), tombstone('p1', 20));
    expect(m.profile.deleted).toBe(true);
    const state: SyncableState = {
      profiles: [base().profile],
      reviews: {},
      lessons: {},
      ratings: {},
      stickers: {},
      settings: {},
      savedPuzzles: {},
      recentPuzzles: {},
      deletedProfiles: {},
      mateLadder: {},
      outbox: [],
    };
    const next = applyDocs(state, [m]);
    expect(next.profiles).toHaveLength(0);
    expect(next.deletedProfiles!.p1).toBe(20);
  });
});
