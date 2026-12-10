import { useState, type ChangeEvent } from 'react';
import { demoLogs } from '../lib/demo';
import { hashPin } from '../lib/pin';
import type { DayLog, Goal, Settings } from '../lib/types';

interface Props {
  logs: DayLog[];
  settings: Settings;
  persistent: boolean;
  onSettings: (s: Settings) => void;
  onReplace: (logs: DayLog[], s: Settings) => void;
  onWipe: () => void;
}

interface ExportFile {
  app: 'luna-cycle';
  version: 1;
  exportedAt: string;
  settings: Settings;
  logs: DayLog[];
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Validate imported JSON and keep only known fields. */
function parseImport(text: string): ExportFile {
  const raw = JSON.parse(text);
  if (raw?.app !== 'luna-cycle' || !Array.isArray(raw.logs)) throw new Error('This is not a Luna Cycle export.');
  const flows = ['spotting', 'light', 'medium', 'heavy'];
  const logs: DayLog[] = raw.logs
    .filter((l: unknown): l is Record<string, unknown> => !!l && typeof l === 'object' && DATE_RE.test(String((l as DayLog).date)))
    .map((l: Record<string, unknown>) => ({
      date: String(l.date),
      flow: flows.includes(String(l.flow)) ? (l.flow as DayLog['flow']) : undefined,
      symptoms: Array.isArray(l.symptoms) ? l.symptoms.map(String).slice(0, 40) : [],
      mood: typeof l.mood === 'string' ? l.mood.slice(0, 40) : undefined,
      sleepHours: typeof l.sleepHours === 'number' ? l.sleepHours : undefined,
      waterGlasses: typeof l.waterGlasses === 'number' ? l.waterGlasses : undefined,
      notes: typeof l.notes === 'string' ? l.notes.slice(0, 2000) : undefined,
      updatedAt: typeof l.updatedAt === 'number' ? l.updatedAt : Date.now(),
    }));
  const s = raw.settings ?? {};
  const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && v >= lo && v <= hi ? Math.round(v) : d);
  const settings: Settings = {
    onboarded: true,
    cycleLength: num(s.cycleLength, 18, 50, 28),
    periodLength: num(s.periodLength, 1, 10, 5),
    goal: s.goal === 'conceive' ? 'conceive' : 'track',
    pinHash: typeof s.pinHash === 'string' ? s.pinHash : undefined,
  };
  return { app: 'luna-cycle', version: 1, exportedAt: String(raw.exportedAt ?? ''), settings, logs };
}

export function Privacy({ logs, settings, persistent, onSettings, onReplace, onWipe }: Props) {
  const [exportText, setExportText] = useState('');
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirm, setConfirm] = useState<null | 'wipe' | 'demo' | 'import'>(null);
  const [pin, setPin] = useState('');

  const makeExport = () => {
    const file: ExportFile = { app: 'luna-cycle', version: 1, exportedAt: new Date().toISOString(), settings, logs };
    setExportText(JSON.stringify(file, null, 2));
    setCopied(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
    } catch {
      setMsg({ kind: 'err', text: 'Copy was blocked. Select the text and copy it by hand.' });
    }
  };

  const readFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setImportText(await f.text());
  };

  const doImport = () => {
    try {
      const data = parseImport(importText);
      onReplace(data.logs, data.settings);
      setMsg({ kind: 'ok', text: `Imported ${data.logs.length} days.` });
      setImportText('');
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Could not read that file.' });
    }
    setConfirm(null);
  };

  const setLock = async () => {
    if (!/^\d{4}$/.test(pin)) return setMsg({ kind: 'err', text: 'Use exactly 4 digits.' });
    onSettings({ ...settings, pinHash: await hashPin(pin) });
    setPin('');
    setMsg({ kind: 'ok', text: 'PIN lock is on. You will be asked for it next time you open the app.' });
  };

  const field = (key: 'cycleLength' | 'periodLength', lo: number, hi: number) => (e: ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    if (v >= lo && v <= hi) onSettings({ ...settings, [key]: v });
  };

  return (
    <section className="privacy">
      <h1>Privacy &amp; data</h1>

      <div className="card shield">
        <h2>Your data stays on this device</h2>
        <ul className="plain">
          <li>No account, no server, no analytics or ad trackers.</li>
          <li>{persistent ? 'Entries are saved in this browser’s local database.' : 'This browser blocked local storage, so entries are kept in memory only.'}</li>
          <li>
            <b>Not encrypted.</b> Anyone who can use this browser profile can read the data. A production app would encrypt it.
          </li>
        </ul>
        {msg && <p className={`msg ${msg.kind}`} role="status">{msg.text}</p>}
      </div>

      <div className="card">
        <h2>Cycle settings</h2>
        <p className="muted">Used until you have logged enough cycles for the app to learn your own pattern.</p>
        <div className="form-row">
          <label>
            Usual cycle length
            <input type="number" min={18} max={50} value={settings.cycleLength} onChange={field('cycleLength', 18, 50)} />
          </label>
          <label>
            Usual period length
            <input type="number" min={1} max={10} value={settings.periodLength} onChange={field('periodLength', 1, 10)} />
          </label>
          <label>
            Goal
            <select value={settings.goal} onChange={(e) => onSettings({ ...settings, goal: e.target.value as Goal })}>
              <option value="track">Track my cycle</option>
              <option value="conceive">Trying to conceive</option>
            </select>
          </label>
        </div>
      </div>

      <div className="card">
        <h2>App lock</h2>
        {settings.pinHash ? (
          <>
            <p>A 4-digit PIN is set. It hides the screen; it does not encrypt data.</p>
            <button className="btn" onClick={() => onSettings({ ...settings, pinHash: undefined })}>
              Remove PIN
            </button>
          </>
        ) : (
          <div className="form-row">
            <label>
              New 4-digit PIN
              <input inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            </label>
            <button className="btn primary" onClick={setLock}>
              Turn on lock
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Export</h2>
        <p className="muted">Creates a JSON copy of every entry. Copy it somewhere safe.</p>
        <div className="actions">
          <button className="btn" onClick={makeExport}>
            Create export
          </button>
          {exportText && (
            <button className="btn primary" onClick={copy}>
              {copied ? 'Copied' : 'Copy to clipboard'}
            </button>
          )}
        </div>
        {exportText && <textarea readOnly rows={6} value={exportText} aria-label="Export JSON" />}
      </div>

      <div className="card">
        <h2>Import</h2>
        <p className="muted">Replaces everything here with the contents of a Luna Cycle export.</p>
        <input type="file" accept="application/json,.json" onChange={readFile} aria-label="Choose export file" />
        <textarea rows={4} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="…or paste export JSON here" aria-label="Import JSON" />
        <button className="btn" disabled={!importText.trim()} onClick={() => setConfirm('import')}>
          Import
        </button>
      </div>

      <div className="card">
        <h2>Sample data</h2>
        <p className="muted">Loads seven months of made-up cycles and symptoms so you can explore the app. Replaces current entries.</p>
        <button className="btn" onClick={() => setConfirm('demo')}>
          Load sample data
        </button>
      </div>

      <div className="card danger">
        <h2>Delete everything</h2>
        <p className="muted">Removes all entries and settings from this browser. This cannot be undone.</p>
        <button className="btn warn" onClick={() => setConfirm('wipe')}>
          Delete all data
        </button>
      </div>

      {confirm && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="modal-box">
            <h2 id="confirm-title">
              {confirm === 'wipe' ? 'Delete all data?' : confirm === 'demo' ? 'Replace with sample data?' : 'Replace with imported data?'}
            </h2>
            <p>
              {logs.length} logged days will be {confirm === 'wipe' ? 'deleted' : 'replaced'}. Export first if you want a copy.
            </p>
            <div className="actions">
              <button className="btn" onClick={() => setConfirm(null)} autoFocus>
                Cancel
              </button>
              <button
                className={`btn ${confirm === 'wipe' ? 'warn' : 'primary'}`}
                onClick={() => {
                  if (confirm === 'wipe') onWipe();
                  else if (confirm === 'demo') {
                    onReplace(demoLogs(), { ...settings, onboarded: true });
                    setMsg({ kind: 'ok', text: 'Sample data loaded.' });
                  } else return doImport();
                  setConfirm(null);
                }}
              >
                {confirm === 'wipe' ? 'Delete' : 'Replace'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
