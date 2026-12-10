import { useState } from 'react';
import { ARTICLES, PHASES } from '../data/content';
import type { DateKey } from '../lib/dates';
import { cycleDay, phaseForDay, type Prediction } from '../lib/predict';
import type { Phase } from '../lib/types';

const FILTERS: (Phase | 'all')[] = ['all', 'menstrual', 'follicular', 'fertile', 'luteal'];

export function Learn({ p, today }: { p: Prediction; today: DateKey }) {
  const day = cycleDay(p, today);
  const current = day ? phaseForDay(Math.min(day, p.cycleLength), p.cycleLength, p.periodLength) : null;
  const [filter, setFilter] = useState<Phase | 'all'>('all');
  const [open, setOpen] = useState<string | null>(null);

  const list = ARTICLES.filter((a) => filter === 'all' || a.phases.includes(filter)).sort((a, b) => {
    if (!current) return 0;
    return Number(b.phases.includes(current)) - Number(a.phases.includes(current));
  });

  return (
    <section>
      <h1>Learn</h1>
      <p className="lede">
        Short reads on your cycle.
        {current && ` Articles for your current phase, ${PHASES[current].name.toLowerCase()}, come first.`}
      </p>
      <div className="chips filters" role="group" aria-label="Filter by phase">
        {FILTERS.map((f) => (
          <button key={f} className={`chip ${filter === f ? 'on' : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : PHASES[f].name}
          </button>
        ))}
      </div>
      <div className="articles">
        {list.map((a) => {
          const isOpen = open === a.id;
          return (
            <article key={a.id} className={`card article ${isOpen ? 'open' : ''}`}>
              <button className="art-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : a.id)}>
                <span>
                  <span className="read-title">{a.title}</span>
                  <span className="muted">
                    {a.minutes} min read{current && a.phases.includes(current) ? ' · for your phase now' : ''}
                  </span>
                </span>
                <span className="chev" aria-hidden="true">
                  {isOpen ? '−' : '+'}
                </span>
              </button>
              {isOpen && (
                <div className="art-body">
                  {a.body.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                  <p className="fine">General information, not medical advice. Not yet reviewed by a clinician.</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
