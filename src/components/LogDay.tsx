import { useEffect, useRef, useState } from 'react';
import { FLOWS, MOODS, SYMPTOM_GROUPS } from '../data/content';
import { addDays, formatLong, type DateKey } from '../lib/dates';
import type { DayLog, Flow } from '../lib/types';

interface Props {
  date: DateKey;
  today: DateKey;
  log?: DayLog;
  onSave: (l: DayLog) => void;
  onDate: (d: DateKey) => void;
}

export function LogDay({ date, today, log, onSave, onDate }: Props) {
  const [draft, setDraft] = useState<DayLog>(log ?? { date, symptoms: [], updatedAt: 0 });
  const [saved, setSaved] = useState(false);
  const timer = useRef<number>();
  const pending = useRef<DayLog | null>(null);
  const saveRef = useRef(onSave);
  saveRef.current = onSave;

  // Notes autosave after a pause; every other control saves at once.
  // A pending save is flushed when the screen closes, so no typing is lost.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (pending.current) saveRef.current(pending.current);
    },
    [],
  );

  const commit = (next: DayLog, delay = 0) => {
    const stamped = { ...next, updatedAt: Date.now() };
    setDraft(stamped);
    pending.current = stamped;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      pending.current = null;
      onSave(stamped);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1400);
    }, delay);
  };

  const toggleSymptom = (s: string) =>
    commit({
      ...draft,
      symptoms: draft.symptoms.includes(s) ? draft.symptoms.filter((x) => x !== s) : [...draft.symptoms, s],
    });

  const step = (key: 'sleepHours' | 'waterGlasses', delta: number, min: number, max: number, start: number) => {
    const cur = draft[key];
    const val = cur == null ? start : Math.min(max, Math.max(min, cur + delta));
    commit({ ...draft, [key]: val });
  };

  const isToday = date === today;

  return (
    <section className="log">
      <div className="log-head">
        <button className="btn icon" onClick={() => onDate(addDays(date, -1))} aria-label="Previous day">
          ‹
        </button>
        <div>
          <p className="date">{isToday ? 'Today' : 'Editing a past day'}</p>
          <h1>{formatLong(date)}</h1>
        </div>
        <button className="btn icon" onClick={() => onDate(addDays(date, 1))} disabled={isToday} aria-label="Next day">
          ›
        </button>
        <span className={`saved ${saved ? 'show' : ''}`} role="status">
          Saved
        </span>
      </div>

      <fieldset className="group">
        <legend>Period flow</legend>
        <div className="chips">
          {FLOWS.map((f) => (
            <button
              key={f.id}
              className={`chip flow-${f.id} ${draft.flow === f.id ? 'on' : ''}`}
              aria-pressed={draft.flow === f.id}
              onClick={() => commit({ ...draft, flow: draft.flow === f.id ? undefined : (f.id as Flow) })}
            >
              <i className={`drop d-${f.id}`} aria-hidden="true" />
              {f.label}
            </button>
          ))}
        </div>
        <p className="fine">Light, medium or heavy flow marks a period day. Spotting does not.</p>
      </fieldset>

      {SYMPTOM_GROUPS.map((g) => (
        <fieldset className="group" key={g.title}>
          <legend>{g.title}</legend>
          <div className="chips">
            {g.items.map((s) => (
              <button key={s} className={`chip ${draft.symptoms.includes(s) ? 'on' : ''}`} aria-pressed={draft.symptoms.includes(s)} onClick={() => toggleSymptom(s)}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      ))}

      <fieldset className="group">
        <legend>Mood</legend>
        <div className="chips">
          {MOODS.map((m) => (
            <button
              key={m}
              className={`chip ${draft.mood === m ? 'on' : ''}`}
              aria-pressed={draft.mood === m}
              onClick={() => commit({ ...draft, mood: draft.mood === m ? undefined : m })}
            >
              {m}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="steppers">
        <Stepper
          label="Sleep"
          value={draft.sleepHours}
          unit="hours"
          onDec={() => step('sleepHours', -0.5, 0, 16, 7)}
          onInc={() => step('sleepHours', 0.5, 0, 16, 7)}
          onClear={() => commit({ ...draft, sleepHours: undefined })}
        />
        <Stepper
          label="Water"
          value={draft.waterGlasses}
          unit="glasses"
          onDec={() => step('waterGlasses', -1, 0, 20, 0)}
          onInc={() => step('waterGlasses', 1, 0, 20, 1)}
          onClear={() => commit({ ...draft, waterGlasses: undefined })}
        />
      </div>

      <fieldset className="group">
        <legend>
          <label htmlFor="notes">Notes</label>
        </legend>
        <textarea
          id="notes"
          rows={3}
          value={draft.notes ?? ''}
          placeholder="Anything else worth remembering"
          onChange={(e) => commit({ ...draft, notes: e.target.value || undefined }, 600)}
        />
      </fieldset>
    </section>
  );
}

function Stepper(props: { label: string; value?: number; unit: string; onDec: () => void; onInc: () => void; onClear: () => void }) {
  const { label, value, unit, onDec, onInc, onClear } = props;
  return (
    <div className="stepper">
      <span className="st-label">{label}</span>
      <div className="st-row">
        <button className="btn icon" onClick={onDec} aria-label={`Less ${label.toLowerCase()}`}>
          −
        </button>
        <span className="st-val">
          {value == null ? '–' : value} <small>{unit}</small>
        </span>
        <button className="btn icon" onClick={onInc} aria-label={`More ${label.toLowerCase()}`}>
          +
        </button>
      </div>
      {value != null && (
        <button className="link" onClick={onClear}>
          Clear
        </button>
      )}
    </div>
  );
}
