import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cases } from '../src/shared/cases';
import {
  advanceStreak,
  caseOfTheDay,
  minutesUntilNextDay,
  resultCard,
  scoreVote,
  todayKey,
  tomorrowKey,
} from '../src/shared/game';

test('every case is unique and complete', () => {
  const ids = new Set(cases.map((c) => c.id));
  assert.equal(ids.size, cases.length, 'duplicate case ids');
  for (const c of cases) {
    assert.ok(c.body.length > 40, `${c.id} body too short`);
    assert.ok(c.signals.length >= 3, `${c.id} needs at least three signals`);
    assert.ok(c.tip.length > 10, `${c.id} missing tip`);
    for (const s of c.signals) {
      const sign = c.verdict === 'scam' ? 1 : -1;
      assert.equal(
        Math.sign(s.weight),
        sign,
        `${c.id} signal "${s.label}" has the wrong sign for a ${c.verdict} case`
      );
    }
  }
});

test('case mix stays playable', () => {
  const scams = cases.filter((c) => c.verdict === 'scam').length;
  const legit = cases.length - scams;
  assert.ok(scams >= 15 && legit >= 8, 'need a believable mix of both sides');
});

test('same day gives the same case for everyone', () => {
  const day = '2026-12-03';
  assert.equal(caseOfTheDay(day).id, caseOfTheDay(day).id);
});

test('day rotation covers different cases', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(Date.UTC(2026, 11, 1 + i));
    seen.add(caseOfTheDay(todayKey(d)).id);
  }
  assert.ok(seen.size >= 5, 'two weeks should not show the same case twice');
});

test('scoring rewards difficulty, speed and disagreeing with the crowd', () => {
  const easy = scoreVote({
    correct: true,
    secondsTaken: 40,
    crowdAgreed: true,
    difficulty: 1,
  });
  const hard = scoreVote({
    correct: true,
    secondsTaken: 8,
    crowdAgreed: false,
    difficulty: 3,
  });
  assert.equal(easy.total, 100);
  assert.equal(hard.total, 285);
  assert.equal(
    scoreVote({ correct: false, secondsTaken: 2, crowdAgreed: false, difficulty: 3 })
      .total,
    0
  );
});

test('streak continues on consecutive days only', () => {
  const start = { lastDay: '2026-12-01', streak: 3, best: 3 };
  assert.equal(advanceStreak(start, '2026-12-02').streak, 4);
  assert.equal(advanceStreak(start, '2026-12-05').streak, 1);
  assert.equal(advanceStreak(start, '2026-12-01').streak, 3);
  assert.equal(advanceStreak(start, '2026-12-05').best, 3);
});

test('day rollover and share card', () => {
  const now = new Date('2026-12-03T23:45:00Z');
  assert.equal(todayKey(now), '2026-12-03');
  assert.equal(tomorrowKey(now), '2026-12-04');
  assert.equal(minutesUntilNextDay(now), 15);
  assert.match(
    resultCard({ day: '2026-12-03', correct: true, points: 125, streak: 4, beatCrowd: true }),
    /streak 4/
  );
});
