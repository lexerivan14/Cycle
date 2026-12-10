import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar } from './components/Calendar';
import { Insights } from './components/Insights';
import { Learn } from './components/Learn';
import { Lock } from './components/Lock';
import { LogDay } from './components/LogDay';
import { Onboarding } from './components/Onboarding';
import { Privacy } from './components/Privacy';
import { Today } from './components/Today';
import { todayKey, type DateKey } from './lib/dates';
import { openStore, type Store } from './lib/db';
import { predict } from './lib/predict';
import { DEFAULT_SETTINGS, type DayLog, type Settings } from './lib/types';

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'log', label: 'Log' },
  { id: 'insights', label: 'Insights' },
  { id: 'learn', label: 'Learn' },
  { id: 'privacy', label: 'Privacy' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const readHash = (): Tab => {
  const h = location.hash.slice(1);
  return (TABS.find((t) => t.id === h)?.id ?? 'today') as Tab;
};

export default function App() {
  const [store, setStore] = useState<Store | null>(null);
  const [logs, setLogs] = useState<Map<DateKey, DayLog>>(new Map());
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [locked, setLocked] = useState(true);
  const [tab, setTab] = useState<Tab>(readHash);
  const [logDate, setLogDate] = useState<DateKey>(todayKey());
  const today = todayKey();

  useEffect(() => {
    let alive = true;
    (async () => {
      const s = await openStore();
      const [all, st] = await Promise.all([s.allLogs(), s.getSettings()]);
      if (!alive) return;
      setLogs(new Map(all.map((l) => [l.date, l])));
      setSettingsState(st);
      setLocked(!!st.pinHash);
      setStore(s);
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onHash = () => setTab(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = useCallback((t: Tab) => {
    location.hash = t;
    setTab(t);
    window.scrollTo({ top: 0 });
  }, []);

  const saveLog = useCallback(
    async (log: DayLog) => {
      const empty =
        !log.flow && !log.symptoms.length && !log.mood && log.sleepHours == null && log.waterGlasses == null && !log.notes;
      setLogs((prev) => {
        const next = new Map(prev);
        if (empty) next.delete(log.date);
        else next.set(log.date, log);
        return next;
      });
      if (empty) await store?.deleteLog(log.date);
      else await store?.putLog(log);
    },
    [store],
  );

  const saveSettings = useCallback(
    async (s: Settings) => {
      setSettingsState(s);
      await store?.putSettings(s);
    },
    [store],
  );

  const replaceAll = useCallback(
    async (all: DayLog[], s: Settings) => {
      setLogs(new Map(all.map((l) => [l.date, l])));
      setSettingsState(s);
      await store?.replaceAll(all, s);
    },
    [store],
  );

  const wipe = useCallback(async () => {
    setLogs(new Map());
    setSettingsState({ ...DEFAULT_SETTINGS });
    await store?.clear();
    go('today');
  }, [store, go]);

  const logList = useMemo(() => [...logs.values()], [logs]);
  const prediction = useMemo(() => predict(logList, settings), [logList, settings]);

  const openLog = (d: DateKey) => {
    setLogDate(d);
    go('log');
  };

  if (!store) return <p className="boot">Loading…</p>;
  if (!settings.onboarded) return <Onboarding onDone={replaceAll} persistent={store.persistent} />;
  if (locked && settings.pinHash) return <Lock pinHash={settings.pinHash} onUnlock={() => setLocked(false)} />;

  return (
    <div className="shell">
      <aside className="nav" aria-label="Main">
        <div className="brand">
          <Moon /> <span>Luna Cycle</span>
        </div>
        <nav>
          {TABS.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              className={tab === t.id ? 'on' : ''}
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (t.id === 'log') setLogDate(today);
                go(t.id);
              }}
            >
              <Icon name={t.id} />
              <span>{t.label}</span>
            </a>
          ))}
        </nav>
      </aside>

      <main className="main">
        {!store.persistent && (
          <p className="banner">
            This browser blocked local storage, so entries last only until you close the page. Export from Privacy to keep a copy.
          </p>
        )}
        {tab === 'today' && (
          <Today p={prediction} logs={logs} settings={settings} today={today} onLog={openLog} onSave={saveLog} onLearn={() => go('learn')} />
        )}
        {tab === 'calendar' && <Calendar p={prediction} logs={logs} today={today} onPick={openLog} />}
        {tab === 'log' && (
          <LogDay
            key={logDate}
            date={logDate}
            today={today}
            log={logs.get(logDate)}
            onSave={saveLog}
            onDate={setLogDate}
          />
        )}
        {tab === 'insights' && <Insights p={prediction} logs={logList} />}
        {tab === 'learn' && <Learn p={prediction} today={today} />}
        {tab === 'privacy' && (
          <Privacy
            logs={logList}
            settings={settings}
            persistent={store.persistent}
            onSettings={saveSettings}
            onReplace={replaceAll}
            onWipe={wipe}
          />
        )}
        <footer className="foot">
          Luna Cycle is a prototype. Predictions are estimates, not medical advice or contraception.
        </footer>
      </main>
    </div>
  );
}

function Moon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="11" fill="var(--period)" />
      <circle cx="17.5" cy="10" r="9" fill="var(--bg)" />
    </svg>
  );
}

const ICONS: Record<Tab, string> = {
  today: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zm0 4v5l3 2',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  log: 'M12 5v14M5 12h14',
  insights: 'M5 20V10M12 20V4M19 20v-7',
  learn: 'M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-6M20 5v13h-6',
  privacy: 'M12 3l7 3v6c0 4.5-3 7.5-7 9c-4-1.5-7-4.5-7-9V6z',
};

function Icon({ name }: { name: Tab }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
