import React, { useEffect, useState, useCallback } from 'react';
import { apiHealth } from '../lib/api';
import { VITE_API_BASE } from '../lib/env';
import { Button } from './Input';

type Status = 'checking' | 'ok' | 'fail';

export default function HealthGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('checking');
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(async () => {
    setStatus('checking');
    setError(null);
    try {
      const res = await apiHealth(); // { ok: true }
      if (res?.ok) setStatus('ok');
      else {
        setStatus('fail');
        setError('Unerwartete Antwort vom Server.');
      }
    } catch (e: any) {
      setStatus('fail');
      setError(e?.message || 'Netzwerkfehler');
    }
  }, []);

  useEffect(() => { check(); }, [check]);

  if (status !== 'ok') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-slate-50">
        <div className="max-w-lg w-full bg-white rounded-2xl shadow p-6 text-center">
          <div className="text-2xl font-semibold text-slate-900">Backend nicht erreichbar</div>
          <p className="text-slate-600 mt-3">
            Bitte stellen Sie sicher, dass Ihr Backend läuft und von diesem Gerät erreichbar ist.
          </p>
          <div className="mt-4 text-sm">
            <div className="font-mono text-slate-700 break-all">
              {VITE_API_BASE}/api/health
            </div>
            {error && <div className="mt-2 text-rose-600">{error}</div>}
          </div>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button onClick={check}>Erneut prüfen</Button>
          </div>
          {status === 'checking' && <div className="mt-4 text-slate-500 text-sm">Prüfe Verbindung…</div>}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}