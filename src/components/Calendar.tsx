import { useMemo, useState } from 'react';
import { fromKey, toKey, type DateKey } from '../lib/dates';
import { marksFor, type Prediction } from '../lib/predict';
import type { DayLog } from '../lib/types';

interface Props {
  p: Prediction;
  logs: Map<DateKey, DayLog>;
  today: DateKey;
  onPick: (d: DateKey) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function Calendar({ p, logs, today, onPick }: Props) {
  const t = fromKey(today);
  const [month, setMonth] = useState({ y: t.getFullYear(), m: t.getMonth() });

  const cells = useMemo(() => {
    const first = new Date(month.y, month.m, 1);
    const lead = (first.getDay() + 6) % 7; // Monday-first
    const days = new Date(month.y, month.m + 1, 0).getDate();
    const out: (DateKey | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= days; d++) out.push(toKey(new Date(month.y, month.m, d)));
    while (out.length % 7) out.push(null);
    return out;
  }, [month]);

  const shift = (n: number) =>
    setMonth(({ y, m }) => {
      const d = new Date(y, m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const title = new Date(month.y, month.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return (
    <section>
      <div className="cal-head">
        <h1>{title}</h1>
        <div className="cal-nav">
          <button className="btn icon" onClick={() => shift(-1)} aria-label="Previous month">
            ‹
          </button>
          <button className="btn" onClick={() => setMonth({ y: t.getFullYear(), m: t.getMonth() })}>
            Today
          </button>
          <button className="btn icon" onClick={() => shift(1)} aria-label="Next month">
            ›
          </button>
        </div>
      </div>

      <div className="cal" role="grid" aria-label={title}>
        {WEEKDAYS.map((w) => (
          <div key={w} className="wd" role="columnheader">
            {w}
          </div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} className="day empty" />;
          const mk = marksFor(d, logs, p);
          const log = logs.get(d);
          const future = d > today;
          const cls = [
            'day',
            mk.period && 'period',
            mk.predictedPeriod && 'predicted',
            mk.fertile && !mk.period && 'fertile',
            mk.ovulation && !mk.period && 'ovu',
            d === today && 'is-today',
          ]
            .filter(Boolean)
            .join(' ');
          const label = [
            fromKey(d).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }),
            mk.period && 'period',
            mk.predictedPeriod && 'predicted period',
            mk.ovulation ? 'estimated ovulation' : mk.fertile && 'fertile window',
            log && (log.symptoms.length || log.mood) && 'has log',
          ]
            .filter(Boolean)
            .join(', ');
          return (
            <button key={d} className={cls} disabled={future} onClick={() => onPick(d)} aria-label={label}>
              <span>{fromKey(d).getDate()}</span>
              {log && (log.symptoms.length > 0 || log.mood || log.notes) && <i className="has-log" />}
              {mk.spotting && <i className="spot" />}
            </button>
          );
        })}
      </div>

      <ul className="legend">
        <li>
          <i className="sw period" /> Period
        </li>
        <li>
          <i className="sw predicted" /> Predicted period
        </li>
        <li>
          <i className="sw fertile" /> Fertile window
        </li>
        <li>
          <i className="sw ovu" /> Estimated ovulation
        </li>
        <li>
          <i className="sw log" /> Symptoms logged
        </li>
      </ul>
      <p className="muted">Tap a past day to log or edit it. Future days show estimates only.</p>
    </section>
  );
}
