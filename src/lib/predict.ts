// Cycle prediction engine.
// Prototype model: recency-weighted mean of past cycle lengths, blended with the
// user's stated cycle length when history is short. Variability widens the
// predicted window. This is an estimate, not a medical or contraceptive tool.

import { addDays, diffDays, type DateKey } from './dates';
import type { DayLog, Phase, Settings } from './types';

/** Cycles outside this range are treated as outliers (missed log, illness, etc.). */
export const MIN_CYCLE = 18;
export const MAX_CYCLE = 50;
/** Typical luteal phase length used to place ovulation before the next period. */
export const LUTEAL_DAYS = 14;
const HISTORY_WINDOW = 6;
const RECENCY_DECAY = 0.8;

export interface Period {
  start: DateKey;
  end: DateKey;
  length: number;
}

export type Regularity = 'unknown' | 'regular' | 'somewhat' | 'irregular';

export interface Prediction {
  periods: Period[];
  lastStart: DateKey | null;
  cycleLength: number; // rounded predicted cycle length in days
  periodLength: number;
  spread: number; // +/- days around the predicted start
  regularity: Regularity;
  cyclesUsed: number;
  nextStart: DateKey | null;
  ovulation: DateKey | null;
  fertileStart: DateKey | null;
  fertileEnd: DateKey | null;
  /** Cycle lengths derived from logs, oldest first, outliers included. */
  history: { start: DateKey; length: number; outlier: boolean }[];
}

export const countsAsPeriod = (l: DayLog) => l.flow === 'light' || l.flow === 'medium' || l.flow === 'heavy';

/**
 * Group logged flow days into periods. A gap of one day without flow is
 * bridged (people often skip logging a light day). Spotting never starts a period.
 */
export function derivePeriods(logs: DayLog[]): Period[] {
  const days = logs.filter(countsAsPeriod).map((l) => l.date).sort();
  const periods: Period[] = [];
  for (const d of days) {
    const cur = periods[periods.length - 1];
    if (cur && diffDays(cur.end, d) <= 2) {
      cur.end = d;
      cur.length = diffDays(cur.start, d) + 1;
    } else {
      periods.push({ start: d, end: d, length: 1 });
    }
  }
  return periods;
}

function weightedMean(values: number[]): number {
  let sum = 0;
  let wsum = 0;
  values.forEach((v, i) => {
    const w = RECENCY_DECAY ** (values.length - 1 - i);
    sum += v * w;
    wsum += w;
  });
  return sum / wsum;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, v) => a + (v - m) ** 2, 0) / (values.length - 1));
}

export function predict(logs: DayLog[], settings: Settings): Prediction {
  const periods = derivePeriods(logs);
  const history = periods.slice(1).map((p, i) => {
    const length = diffDays(periods[i].start, p.start);
    return { start: periods[i].start, length, outlier: length < MIN_CYCLE || length > MAX_CYCLE };
  });
  const valid = history.filter((h) => !h.outlier).map((h) => h.length).slice(-HISTORY_WINDOW);

  // Blend: the stated cycle length acts as one prior cycle until 3 real cycles exist.
  const series = valid.length >= 3 ? valid : [settings.cycleLength, ...valid];
  const cycleLength = Math.round(weightedMean(series));

  const sd = stdDev(valid);
  const regularity: Regularity =
    valid.length < 2 ? 'unknown' : sd <= 2 ? 'regular' : sd <= 4 ? 'somewhat' : 'irregular';
  const spread = valid.length < 2 ? 3 : Math.min(7, Math.max(1, Math.round(sd)));

  // The latest period may still be in progress, so it is left out of the average.
  const done = periods.length > 1 ? periods.slice(0, -1) : periods;
  const recentLengths = done.slice(-HISTORY_WINDOW).map((p) => p.length).filter((n) => n >= 2 && n <= 10);
  const periodLength = recentLengths.length
    ? Math.round(recentLengths.reduce((a, b) => a + b, 0) / recentLengths.length)
    : settings.periodLength;

  const lastStart = periods.length ? periods[periods.length - 1].start : null;
  const nextStart = lastStart ? addDays(lastStart, cycleLength) : null;
  const ovulation = nextStart ? addDays(nextStart, -LUTEAL_DAYS) : null;

  return {
    periods,
    lastStart,
    cycleLength,
    periodLength,
    spread,
    regularity,
    cyclesUsed: valid.length,
    nextStart,
    ovulation,
    fertileStart: ovulation ? addDays(ovulation, -5) : null,
    fertileEnd: ovulation ? addDays(ovulation, 1) : null,
    history,
  };
}

/** Day of cycle (1-based) counted from the latest logged period start. */
export function cycleDay(p: Prediction, date: DateKey): number | null {
  if (!p.lastStart) return null;
  const d = diffDays(p.lastStart, date);
  return d >= 0 ? d + 1 : null;
}

/** Phase for a cycle day in a cycle of the given length. */
export function phaseForDay(day: number, cycleLength: number, periodLength: number): Phase {
  // Next period starts on day cycleLength + 1, so ovulation is LUTEAL_DAYS before that.
  const ov = cycleLength + 1 - LUTEAL_DAYS;
  if (day <= periodLength) return 'menstrual';
  if (day === ov) return 'ovulation';
  if (day >= ov - 5 && day <= ov + 1) return 'fertile';
  if (day < ov - 5) return 'follicular';
  return 'luteal';
}

export interface DayMarks {
  period: boolean; // logged flow (light/medium/heavy)
  spotting: boolean;
  predictedPeriod: boolean;
  fertile: boolean;
  ovulation: boolean;
}

/**
 * Calendar marks for a date: logged period days, plus estimated fertile window
 * and ovulation. Past cycles use their real lengths; the current cycle and the
 * next `ahead` cycles use the predicted length.
 */
export function marksFor(date: DateKey, logs: Map<DateKey, DayLog>, p: Prediction, ahead = 3): DayMarks {
  const log = logs.get(date);
  const marks: DayMarks = {
    period: !!log && countsAsPeriod(log),
    spotting: log?.flow === 'spotting',
    predictedPeriod: false,
    fertile: false,
    ovulation: false,
  };
  const { periods } = p;
  if (!p.lastStart) return marks;

  for (let i = 0; i < periods.length - 1; i++) {
    const s = periods[i].start;
    const next = periods[i + 1].start;
    if (date >= s && date < next) {
      const len = diffDays(s, next);
      if (len >= MIN_CYCLE && len <= MAX_CYCLE) {
        const ph = phaseForDay(diffDays(s, date) + 1, len, 0);
        marks.ovulation = ph === 'ovulation';
        marks.fertile = ph === 'fertile' || ph === 'ovulation';
      }
      return marks;
    }
  }

  const since = diffDays(p.lastStart, date);
  if (since < 0) return marks;
  const k = Math.floor(since / p.cycleLength);
  if (k > ahead) return marks;
  const ph = phaseForDay(since - k * p.cycleLength + 1, p.cycleLength, p.periodLength);
  if (k >= 1 && ph === 'menstrual' && !marks.period) marks.predictedPeriod = true;
  marks.ovulation = ph === 'ovulation';
  marks.fertile = ph === 'fertile' || ph === 'ovulation';
  return marks;
}

/** Phase of a past date, using the real cycle it belongs to. Null if unknown. */
export function historicalPhase(date: DateKey, p: Prediction): Phase | null {
  const { periods } = p;
  for (let i = periods.length - 1; i >= 0; i--) {
    const s = periods[i].start;
    if (date < s) continue;
    const next = periods[i + 1]?.start;
    const len = next ? diffDays(s, next) : p.cycleLength;
    if (len < MIN_CYCLE || len > MAX_CYCLE) return null;
    const day = diffDays(s, date) + 1;
    if (day > len) return null;
    return phaseForDay(day, len, periods[i].length);
  }
  return null;
}

export type Status =
  | { kind: 'empty' }
  | { kind: 'period'; day: number }
  | { kind: 'upcoming'; days: number }
  | { kind: 'due'; days: number } // inside the predicted window; days may be negative
  | { kind: 'late'; days: number };

export function status(p: Prediction, today: DateKey): Status {
  if (!p.lastStart || !p.nextStart) return { kind: 'empty' };
  const last = p.periods[p.periods.length - 1];
  const day = cycleDay(p, today);
  if (day !== null && today <= last.end) return { kind: 'period', day };
  const until = diffDays(today, p.nextStart);
  if (until > p.spread) return { kind: 'upcoming', days: until };
  if (until >= -p.spread) return { kind: 'due', days: until };
  return { kind: 'late', days: -until };
}
