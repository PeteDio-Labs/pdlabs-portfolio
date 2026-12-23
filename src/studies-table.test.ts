import { test, expect } from 'bun:test';
import { plan, hashOf } from '../scripts/studies-table.ts';

const now = '2026-12-15T15:00:00.000Z';

test('an unchanged study keeps its modified date', () => {
  const r = { slug: 'a', hash: hashOf('x'), modified: '2026-01-01T00:00:00.000Z' };
  expect(plan({ a: hashOf('x') }, [r], now)).toEqual({ put: [], keep: [r], del: [] });
});

test('a changed or new study gets the seed time, and a removed one is deleted', () => {
  const remote = [{ slug: 'a', hash: hashOf('old'), modified: '2026-01-01T00:00:00.000Z' }, { slug: 'gone', hash: 'h', modified: 'm' }];
  const p = plan({ a: hashOf('new'), b: hashOf('b') }, remote, now);
  expect(p.put.map((r) => [r.slug, r.modified])).toEqual([['a', now], ['b', now]]);
  expect(p.del).toEqual(['gone']);
});

test('a study with no row takes its first-seen date, and a changed one takes the seed time', () => {
  const remote = [{ slug: 'a', hash: hashOf('old'), modified: '2026-01-01T00:00:00.000Z' }];
  const p = plan({ a: hashOf('new'), b: hashOf('b') }, remote, now, () => '2026-11-01T00:00:00.000Z');
  expect(p.put.map((r) => [r.slug, r.modified])).toEqual([['a', now], ['b', '2026-11-01T00:00:00.000Z']]);
});
