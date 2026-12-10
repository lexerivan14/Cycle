// Synthetic sample data so the prototype can be demoed without months of logging.

import { addDays, todayKey } from './dates';
import type { DayLog, Flow } from './types';

const FLOWS: Flow[] = ['heavy', 'heavy', 'medium', 'light', 'light'];
const GAPS = [29, 27, 31, 28, 33, 28]; // oldest first; mildly irregular

/** Deterministic pseudo-random so demo data looks the same every time. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function demoLogs(): DayLog[] {
  const rand = rng(7);
  const today = todayKey();
  // Last period started 9 days ago; walk back through the gaps.
  const starts = [addDays(today, -9)];
  for (let i = GAPS.length - 1; i >= 0; i--) starts.unshift(addDays(starts[0], -GAPS[i]));

  const logs = new Map<string, DayLog>();
  const get = (date: string) => {
    const l = logs.get(date) ?? { date, symptoms: [], updatedAt: Date.now() };
    logs.set(date, l);
    return l;
  };

  starts.forEach((s, ci) => {
    const len = ci % 3 === 0 ? 4 : 5;
    for (let i = 0; i < len; i++) {
      const l = get(addDays(s, i));
      l.flow = FLOWS[i];
      if (i < 2) l.symptoms.push('cramps');
      if (i === 0 && rand() > 0.4) l.symptoms.push('fatigue');
      if (i === 1 && rand() > 0.5) l.symptoms.push('backache');
    }
    // Premenstrual days.
    for (let d = 1; d <= 3; d++) {
      const date = addDays(s, -d);
      if (date >= starts[0]) {
        const l = get(date);
        if (rand() > 0.35) l.symptoms.push('bloating');
        if (rand() > 0.5) l.symptoms.push('tender breasts');
        if (d === 2 && rand() > 0.4) l.mood = 'irritable';
      }
    }
    // Mid-cycle energy.
    const mid = get(addDays(s, 12));
    mid.mood = 'energetic';
    if (rand() > 0.5) mid.symptoms.push('high libido');
  });

  for (let d = -40; d <= 0; d++) {
    if (rand() > 0.55) {
      const l = get(addDays(today, d));
      l.sleepHours = 6 + Math.round(rand() * 6) / 2;
      l.waterGlasses = 4 + Math.floor(rand() * 5);
    }
  }
  return [...logs.values()].filter((l) => l.date <= today);
}
