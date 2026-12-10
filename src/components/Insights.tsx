import { formatShort } from '../lib/dates';
import { historicalPhase, MAX_CYCLE, type Prediction } from '../lib/predict';
import type { DayLog, Phase } from '../lib/types';

interface Props {
  p: Prediction;
  logs: DayLog[];
}

const COLS: { id: 'menstrual' | 'follicular' | 'fertile' | 'luteal'; label: string }[] = [
  { id: 'menstrual', label: 'Period' },
  { id: 'follicular', label: 'Follicular' },
  { id: 'fertile', label: 'Fertile' },
  { id: 'luteal', label: 'Luteal' },
];

const colOf = (ph: Phase) => (ph === 'ovulation' ? 'fertile' : ph);

export function Insights({ p, logs }: Props) {
  const history = p.history.slice(-8);
  const maxLen = Math.max(MAX_CYCLE * 0.8, ...history.map((h) => h.length));

  // Count each symptom by the phase of the day it was logged.
  const counts = new Map<string, Record<string, number>>();
  for (const l of logs) {
    const ph = historicalPhase(l.date, p);
    if (!ph) continue;
    for (const s of [...l.symptoms, ...(l.mood ? [`mood: ${l.mood}`] : [])]) {
      const row = counts.get(s) ?? { menstrual: 0, follicular: 0, fertile: 0, luteal: 0 };
      row[colOf(ph)]++;
      counts.set(s, row);
    }
  }
  const rows = [...counts.entries()]
    .map(([name, c]) => ({ name, c, total: Object.values(c).reduce((a, b) => a + b, 0) }))
    .filter((r) => r.total >= 2)
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);
  const peak = Math.max(1, ...rows.flatMap((r) => Object.values(r.c)));

  const findings = rows.slice(0, 3).map((r) => {
    const top = COLS.reduce((a, b) => (r.c[b.id] > r.c[a.id] ? b : a));
    const share = Math.round((r.c[top.id] / r.total) * 100);
    return `${cap(r.name)} shows up most in your ${top.label.toLowerCase()} phase (${share}% of ${r.total} logs).`;
  });

  const sleepLogs = logs.filter((l) => l.sleepHours != null);
  const avgSleep = sleepLogs.length ? sleepLogs.reduce((a, l) => a + l.sleepHours!, 0) / sleepLogs.length : null;

  return (
    <section>
      <h1>Your patterns</h1>
      <div className="stats">
        <Stat label="Average cycle" value={p.cyclesUsed ? `${p.cycleLength} days` : '–'} note={p.cyclesUsed ? `from ${p.cyclesUsed} cycles` : 'log 2 periods to see this'} />
        <Stat label="Average period" value={`${p.periodLength} days`} />
        <Stat label="Regularity" value={{ unknown: 'Not enough data', regular: 'Regular', somewhat: 'Fairly regular', irregular: 'Irregular' }[p.regularity]} note={p.regularity !== 'unknown' ? `prediction window ±${p.spread} days` : undefined} />
        <Stat label="Average sleep" value={avgSleep ? `${avgSleep.toFixed(1)} h` : '–'} note={sleepLogs.length ? `${sleepLogs.length} nights logged` : undefined} />
      </div>

      <div className="card">
        <h2>Cycle length history</h2>
        {history.length ? (
          <div className="bars">
            {history.map((h) => (
              <div key={h.start} className={`bar-row ${h.outlier ? 'outlier' : ''}`}>
                <span className="bar-label">{formatShort(h.start)}</span>
                <span className="bar-track">
                  <span className="bar" style={{ width: `${(h.length / maxLen) * 100}%` }} />
                </span>
                <span className="bar-val">
                  {h.length} d{h.outlier ? ' · ignored' : ''}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">Log at least two periods to see cycle lengths.</p>
        )}
        <p className="fine">Cycles shorter than 18 or longer than 50 days are left out of predictions, since they often mean a missed log.</p>
      </div>

      <div className="card">
        <h2>Symptoms by phase</h2>
        {rows.length ? (
          <>
            <ul className="findings">
              {findings.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <div className="scroll">
              <table className="heat">
                <thead>
                  <tr>
                    <th scope="col">Logged</th>
                    {COLS.map((c) => (
                      <th key={c.id} scope="col" className="num">
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.name}>
                      <th scope="row">{r.name}</th>
                      {COLS.map((c) => (
                        <td key={c.id} className="num" style={{ ['--a' as string]: (r.c[c.id] / peak).toFixed(2) }}>
                          {r.c[c.id] || ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="muted">Log symptoms on a few days across your cycle and patterns will appear here.</p>
        )}
      </div>
    </section>
  );
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-val">{value}</span>
      {note && <span className="stat-note">{note}</span>}
    </div>
  );
}
