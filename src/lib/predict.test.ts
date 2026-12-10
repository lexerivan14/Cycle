import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { derivePeriods, marksFor, phaseForDay, predict, status } from './predict';
import { DEFAULT_SETTINGS, type DayLog } from './types';

const settings = { ...DEFAULT_SETTINGS, onboarded: true };

/** Build flow logs: one period of `len` days at each start. */
function periodsAt(starts: string[], len = 5): DayLog[] {
  return starts.flatMap((s) =>
    Array.from({ length: len }, (_, i) => ({ date: addDays(s, i), flow: 'medium' as const, symptoms: [], updatedAt: 0 })),
  );
}

function startsEvery(first: string, gaps: number[]): string[] {
  const out = [first];
  for (const g of gaps) out.push(addDays(out[out.length - 1], g));
  return out;
}

describe('derivePeriods', () => {
  it('groups consecutive flow days and bridges a one-day gap', () => {
    const logs: DayLog[] = [
      { date: '2026-03-01', flow: 'heavy', symptoms: [], updatedAt: 0 },
      { date: '2026-03-02', flow: 'medium', symptoms: [], updatedAt: 0 },
      { date: '2026-03-04', flow: 'light', symptoms: [], updatedAt: 0 },
      { date: '2026-03-20', flow: 'spotting', symptoms: [], updatedAt: 0 },
      { date: '2026-03-29', flow: 'medium', symptoms: [], updatedAt: 0 },
    ];
    expect(derivePeriods(logs)).toEqual([
      { start: '2026-03-01', end: '2026-03-04', length: 4 },
      { start: '2026-03-29', end: '2026-03-29', length: 1 },
    ]);
  });
});

describe('predict', () => {
  it('uses the stated cycle length when only one period is logged', () => {
    const p = predict(periodsAt(['2026-05-01']), { ...settings, cycleLength: 30 });
    expect(p.cycleLength).toBe(30);
    expect(p.nextStart).toBe('2026-05-31');
    expect(p.ovulation).toBe('2026-05-17');
    expect(p.fertileStart).toBe('2026-05-12');
    expect(p.fertileEnd).toBe('2026-05-18');
    expect(p.regularity).toBe('unknown');
    expect(p.spread).toBe(3);
  });

  it('predicts tightly for regular cycles', () => {
    const p = predict(periodsAt(startsEvery('2026-01-01', [28, 28, 29, 28, 28])), settings);
    expect(p.cycleLength).toBe(28);
    expect(p.regularity).toBe('regular');
    expect(p.spread).toBe(1);
    expect(p.periodLength).toBe(5);
  });

  it('widens the window for irregular cycles and weights recent cycles', () => {
    const p = predict(periodsAt(startsEvery('2026-01-01', [24, 38, 27, 35, 40])), settings);
    expect(p.regularity).toBe('irregular');
    expect(p.spread).toBeGreaterThanOrEqual(5);
    // Recent long cycles pull the estimate above the plain mean (32.8).
    expect(p.cycleLength).toBeGreaterThan(33);
  });

  it('ignores outlier cycles such as a missed log', () => {
    const p = predict(periodsAt(startsEvery('2026-01-01', [28, 28, 56, 28])), settings);
    expect(p.history.filter((h) => h.outlier)).toHaveLength(1);
    expect(p.cycleLength).toBe(28);
  });
});

describe('phases and status', () => {
  it('places phases in a 28-day cycle', () => {
    expect(phaseForDay(3, 28, 5)).toBe('menstrual');
    expect(phaseForDay(7, 28, 5)).toBe('follicular');
    expect(phaseForDay(10, 28, 5)).toBe('fertile');
    expect(phaseForDay(15, 28, 5)).toBe('ovulation');
    expect(phaseForDay(20, 28, 5)).toBe('luteal');
  });

  it('reports period, upcoming, due and late', () => {
    const p = predict(periodsAt(['2026-05-01']), settings); // next 2026-05-29, spread 3
    expect(status(p, '2026-05-03')).toEqual({ kind: 'period', day: 3 });
    expect(status(p, '2026-05-10')).toEqual({ kind: 'upcoming', days: 19 });
    expect(status(p, '2026-05-27')).toEqual({ kind: 'due', days: 2 });
    expect(status(p, '2026-06-05')).toEqual({ kind: 'late', days: 7 });
  });

  it('marks predicted periods in future cycles only', () => {
    const logs = periodsAt(['2026-05-01']);
    const map = new Map(logs.map((l) => [l.date, l]));
    const p = predict(logs, settings);
    expect(marksFor('2026-05-02', map, p).period).toBe(true);
    expect(marksFor('2026-05-30', map, p).predictedPeriod).toBe(true);
    expect(marksFor('2026-05-15', map, p).ovulation).toBe(true);
  });
});
