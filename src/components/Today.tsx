import { ARTICLES, PHASES } from '../data/content';
import { addDays, formatLong, formatShort, type DateKey } from '../lib/dates';
import { cycleDay, phaseForDay, status, type Prediction } from '../lib/predict';
import type { DayLog, Phase, Settings } from '../lib/types';

interface Props {
  p: Prediction;
  logs: Map<DateKey, DayLog>;
  settings: Settings;
  today: DateKey;
  onLog: (d: DateKey) => void;
  onSave: (l: DayLog) => void;
  onLearn: () => void;
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function Today({ p, logs, settings, today, onLog, onSave, onLearn }: Props) {
  const st = status(p, today);
  const day = cycleDay(p, today);
  const phase: Phase | null =
    st.kind === 'period' ? 'menstrual' : day ? phaseForDay(Math.min(day, p.cycleLength), p.cycleLength, 0) : null;
  const info = phase ? PHASES[phase] : null;
  const todayLog = logs.get(today);

  const headline = (() => {
    switch (st.kind) {
      case 'empty':
        return { big: 'No period logged yet', small: 'Log the first day of your period to start predictions.' };
      case 'period':
        return { big: `Period day ${st.day}`, small: `Your periods usually last ${plural(p.periodLength, 'day')}.` };
      case 'upcoming':
        return { big: `Period in ${plural(st.days, 'day')}`, small: `Expected ${rangeText(p)}` };
      case 'due':
        return {
          big:
            st.days > 0
              ? `Period may start in ${plural(st.days, 'day')}`
              : st.days === 0
                ? 'Period expected today'
                : 'Period may start any day',
          small: `You are inside your predicted window, ${rangeText(p)}.`,
        };
      case 'late':
        return {
          big: `${plural(st.days, 'day')} later than expected`,
          small: 'Stress, travel and illness can delay a period. Consider a pregnancy test if it applies to you.',
        };
    }
  })();

  const startPeriod = () =>
    onSave({ ...(todayLog ?? { date: today, symptoms: [] }), flow: 'medium', updatedAt: Date.now() });

  const suggested = phase ? ARTICLES.find((a) => a.phases.includes(phase)) : ARTICLES[0];
  const conceive = settings.goal === 'conceive';

  return (
    <section className="today">
      <p className="date">{formatLong(today)}</p>
      <div className="hero">
        <Ring p={p} day={day} />
        <div className="hero-text">
          <h1>{headline.big}</h1>
          <p className="lede">{headline.small}</p>
          {p.lastStart && (
            <p className="confidence">
              {p.cyclesUsed < 2
                ? 'Based on your onboarding answers. Predictions sharpen after 3 logged cycles.'
                : `Based on ${plural(p.cyclesUsed, 'cycle')}. Your cycles look ${regularityText(p)}, so the window is ±${plural(p.spread, 'day')}.`}
            </p>
          )}
          <div className="actions">
            {st.kind !== 'period' && (
              <button className="btn primary" onClick={startPeriod}>
                Period started today
              </button>
            )}
            <button className={`btn ${st.kind === 'period' ? 'primary' : ''}`} onClick={() => onLog(today)}>
              {todayLog ? 'Edit today’s log' : 'Log symptoms'}
            </button>
          </div>
        </div>
      </div>

      <div className="cards">
        {info && phase && (
          <article className={`card phase-${phase}`}>
            <h2>{info.name}</h2>
            <p>{info.short}</p>
            <p className="tip">{info.tip}</p>
          </article>
        )}

        {p.nextStart && p.fertileStart && p.fertileEnd && p.ovulation && (
          <article className="card">
            <h2>{conceive ? 'Fertility estimates' : 'Coming up'}</h2>
            <ul className="upcoming">
              <li>
                <i className="dot period" /> Next period <b>{rangeText(p)}</b>
              </li>
              <li>
                <i className="dot fertile" /> Fertile window{' '}
                <b>
                  {formatShort(p.fertileStart)} – {formatShort(p.fertileEnd)}
                </b>
              </li>
              <li>
                <i className="dot ovu" /> Estimated ovulation <b>{formatShort(p.ovulation)}</b>
              </li>
            </ul>
            <p className="fine">Calendar estimates only. Not for contraception.</p>
          </article>
        )}

        <article className="card">
          <h2>Today’s log</h2>
          {todayLog ? (
            <div className="chips readonly">
              {todayLog.flow && <span className="chip on">{todayLog.flow} flow</span>}
              {todayLog.mood && <span className="chip on">{todayLog.mood}</span>}
              {todayLog.symptoms.map((s) => (
                <span key={s} className="chip on">
                  {s}
                </span>
              ))}
              {todayLog.sleepHours != null && <span className="chip">{todayLog.sleepHours} h sleep</span>}
              {todayLog.waterGlasses != null && <span className="chip">{todayLog.waterGlasses} glasses of water</span>}
            </div>
          ) : (
            <p className="muted">Nothing logged yet today.</p>
          )}
        </article>

        {suggested && (
          <button className="card read" onClick={onLearn}>
            <h2>Read today</h2>
            <span className="read-title">{suggested.title}</span>
            <span className="muted">{suggested.minutes} min read</span>
          </button>
        )}
      </div>
    </section>
  );
}

function rangeText(p: Prediction) {
  if (!p.nextStart) return '';
  return `${formatShort(addDays(p.nextStart, -p.spread))} – ${formatShort(addDays(p.nextStart, p.spread))}`;
}

function regularityText(p: Prediction) {
  return { unknown: 'new', regular: 'regular', somewhat: 'fairly regular', irregular: 'irregular' }[p.regularity];
}

/** Cycle ring: one segment per day, coloured by phase, with a marker on today. */
function Ring({ p, day }: { p: Prediction; day: number | null }) {
  const L = p.cycleLength;
  const R = 96;
  const C = 120;
  const gap = L > 40 ? 0.6 : 1.2; // degrees between day segments
  const pt = (deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [C + R * Math.cos(a), C + R * Math.sin(a)];
  };
  const arc = (d: number) => {
    const [x0, y0] = pt(((d - 1) / L) * 360 + gap / 2);
    const [x1, y1] = pt((d / L) * 360 - gap / 2);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const shown = day === null ? null : Math.min(day, L);
  const [mx, my] = shown ? pt(((shown - 0.5) / L) * 360) : [0, 0];

  return (
    <div className="ring">
      <svg viewBox="0 0 240 240" role="img" aria-label={day ? `Cycle day ${day} of about ${L}` : 'Cycle ring'}>
        {Array.from({ length: L }, (_, i) => (
          <path key={i} d={arc(i + 1)} className={`seg seg-${phaseForDay(i + 1, L, p.periodLength)}`} />
        ))}
        {shown && <circle className="marker" cx={mx} cy={my} r="11" />}
      </svg>
      <div className="ring-center">
        {day ? (
          <>
            <span className="ring-label">Cycle day</span>
            <span className="ring-num">{day}</span>
            <span className="ring-label">of about {L}</span>
          </>
        ) : (
          <span className="ring-label">Log a period to begin</span>
        )}
      </div>
    </div>
  );
}
