import { useState } from 'react';
import { addDays, todayKey } from '../lib/dates';
import { demoLogs } from '../lib/demo';
import { DEFAULT_SETTINGS, type DayLog, type Goal, type Settings } from '../lib/types';

interface Props {
  persistent: boolean;
  onDone: (logs: DayLog[], s: Settings) => void;
}

export function Onboarding({ persistent, onDone }: Props) {
  const today = todayKey();
  const [step, setStep] = useState(0);
  const [lastStart, setLastStart] = useState(addDays(today, -10));
  const [unsureDate, setUnsureDate] = useState(false);
  const [periodLength, setPeriodLength] = useState(5);
  const [cycleLength, setCycleLength] = useState(28);
  const [goal, setGoal] = useState<Goal>('track');

  const finish = () => {
    const logs: DayLog[] = unsureDate
      ? []
      : Array.from({ length: periodLength }, (_, i) => addDays(lastStart, i))
          .filter((d) => d <= today)
          .map((d, i) => ({ date: d, flow: i < 2 ? 'heavy' : i < 4 ? 'medium' : 'light', symptoms: [], updatedAt: Date.now() }));
    onDone(logs, { ...DEFAULT_SETTINGS, onboarded: true, cycleLength, periodLength, goal });
  };

  const demo = () => onDone(demoLogs(), { ...DEFAULT_SETTINGS, onboarded: true });

  return (
    <main className="onboard">
      <div className="ob-card">
        <div className="ob-progress" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <i key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>

        {step === 0 && (
          <>
            <svg className="ob-moon" viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="52" fill="var(--period)" />
              <circle cx="82" cy="46" r="44" fill="var(--surface)" />
              <circle cx="30" cy="80" r="4" fill="var(--fertile)" />
              <circle cx="44" cy="96" r="3" fill="var(--ovu)" />
            </svg>
            <h1>Know your cycle</h1>
            <p className="lede">Luna Cycle predicts your period and fertile window, and learns from what you log.</p>
            <ul className="plain">
              <li>No account. Your entries stay {persistent ? 'in this browser' : 'in this page only (storage is blocked here)'}.</li>
              <li>Predictions are estimates, not medical advice or contraception.</li>
            </ul>
            <div className="actions">
              <button className="btn primary" onClick={() => setStep(1)}>
                Get started
              </button>
              <button className="btn" onClick={demo}>
                Explore with sample data
              </button>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h1>When did your last period start?</h1>
            <label className="ob-field">
              First day of last period
              <input type="date" value={lastStart} max={today} min={addDays(today, -90)} disabled={unsureDate} onChange={(e) => e.target.value && setLastStart(e.target.value)} />
            </label>
            <label className="check">
              <input type="checkbox" checked={unsureDate} onChange={(e) => setUnsureDate(e.target.checked)} />I don’t remember
            </label>
            <label className="ob-field">
              How many days does it usually last?
              <NumberPick value={periodLength} min={1} max={10} onChange={setPeriodLength} unit="days" />
            </label>
            <Nav back={() => setStep(0)} next={() => setStep(2)} />
          </>
        )}

        {step === 2 && (
          <>
            <h1>How long is your cycle?</h1>
            <p className="muted">From the first day of one period to the day before the next. Most are 21 to 35 days.</p>
            <label className="ob-field">
              Usual cycle length
              <NumberPick value={cycleLength} min={18} max={50} onChange={setCycleLength} unit="days" />
            </label>
            <button className="link" onClick={() => setCycleLength(28)}>
              Not sure? Use 28 days. The app will adjust as you log.
            </button>
            <Nav back={() => setStep(1)} next={() => setStep(3)} />
          </>
        )}

        {step === 3 && (
          <>
            <h1>What brings you here?</h1>
            <div className="goal-grid">
              {(
                [
                  ['track', 'Track my cycle', 'Know when my period is coming and spot patterns.'],
                  ['conceive', 'Trying to conceive', 'See my estimated fertile window first.'],
                ] as const
              ).map(([id, title, text]) => (
                <button key={id} className={`goal ${goal === id ? 'on' : ''}`} aria-pressed={goal === id} onClick={() => setGoal(id)}>
                  <b>{title}</b>
                  <span>{text}</span>
                </button>
              ))}
            </div>
            <Nav back={() => setStep(2)} next={finish} nextLabel="Start tracking" />
          </>
        )}
      </div>
    </main>
  );
}

function Nav({ back, next, nextLabel = 'Continue' }: { back: () => void; next: () => void; nextLabel?: string }) {
  return (
    <div className="actions">
      <button className="btn" onClick={back}>
        Back
      </button>
      <button className="btn primary" onClick={next}>
        {nextLabel}
      </button>
    </div>
  );
}

function NumberPick(props: { value: number; min: number; max: number; unit: string; onChange: (n: number) => void }) {
  const { value, min, max, unit, onChange } = props;
  return (
    <span className="st-row">
      <button type="button" className="btn icon" onClick={() => onChange(Math.max(min, value - 1))} aria-label="Fewer days">
        −
      </button>
      <span className="st-val">
        {value} <small>{unit}</small>
      </span>
      <button type="button" className="btn icon" onClick={() => onChange(Math.min(max, value + 1))} aria-label="More days">
        +
      </button>
    </span>
  );
}
