import { useEffect, useState } from 'react';
import { hashPin } from '../lib/pin';

export function Lock({ pinHash, onUnlock }: { pinHash: string; onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (pin.length !== 4) return;
    let alive = true;
    hashPin(pin).then((h) => {
      if (!alive) return;
      if (h === pinHash) onUnlock();
      else {
        setError(true);
        setPin('');
      }
    });
    return () => {
      alive = false;
    };
  }, [pin, pinHash, onUnlock]);

  const press = (d: string) => {
    setError(false);
    setPin((p) => (p.length < 4 ? p + d : p));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      if (e.key === 'Backspace') setPin((p) => p.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main className="onboard">
      <div className="ob-card lock">
        <h1>Enter your PIN</h1>
        <div className={`pin-dots ${error ? 'shake' : ''}`} aria-label={`${pin.length} of 4 digits entered`}>
          {[0, 1, 2, 3].map((i) => (
            <i key={i} className={i < pin.length ? 'on' : ''} />
          ))}
        </div>
        <p className="msg err" role="status">
          {error ? 'Wrong PIN. Try again.' : ' '}
        </p>
        <div className="pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
            k === '' ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                className="btn key"
                aria-label={k === '⌫' ? 'Delete digit' : k}
                onClick={() => (k === '⌫' ? setPin((p) => p.slice(0, -1)) : press(k))}
              >
                {k}
              </button>
            ),
          )}
        </div>
        <p className="fine">Forgot it? This prototype has no recovery. Clearing site data in the browser resets the app.</p>
      </div>
    </main>
  );
}
