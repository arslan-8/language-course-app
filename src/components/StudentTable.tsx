import React, { useEffect, useState } from 'react';
import { apiDeleteStudent, apiListStudents } from '../lib/api';
import { Button } from './Input';
import { useToast } from './Toast';
import EditStudentModal from './EditStudentModal';
import Loader from './Loader';

function PencilIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}
function TrashIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

const fmtDT = (x?: string) =>
  x ? new Date(x).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '—';

export default function StudentTable() {
  const toast = useToast();
  const [rows, setRows] = useState<any[]>([]);
  const [skip, setSkip] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // edit modal
  const [editingId, setEditingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  async function load(s = 0) {
    try {
      setLoading(true);
      const list = await apiListStudents(s, 20);
      setRows(list);
      setSkip(s);
    } catch (e: any) {
      toast.push({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load().catch(() => {}); /* eslint-disable-line */ }, []);

  async function del(id: number) {
    if (!confirm('Wirklich löschen?')) return;
    try {
      setBusy(true);
      await apiDeleteStudent(id);
      toast.push({ type: 'success', text: 'Gelöscht' });
      await load(skip);
    } catch (e: any) {
      toast.push({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }

  function edit(id: number) {
    setEditingId(id);
    setModalOpen(true);
  }

  return (
    <div className="bg-white rounded-2xl shadow p-6 relative">
      {(loading || busy) && <Loader />}
      <h3 className="text-xl font-semibold mb-4">Studenten</h3>
      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-600">
              <th className="py-2 pr-3">Nachname</th>
              <th className="py-2 pr-3">Vorname</th>
              <th className="py-2 pr-3">Geburtsdatum</th>
              <th className="py-2 pr-3">Land</th>
              <th className="py-2 pr-3">Kurse</th>
              <th className="py-2 pr-3">Aktualisiert am</th>
              <th className="py-2 pr-3">Aktion</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="py-2 pr-3">{r.Nachname}</td>
                <td className="py-2 pr-3">{r.Vorname}</td>
                <td className="py-2 pr-3">{String(r.Geburtsdatum).slice(0, 10)}</td>
                <td className="py-2 pr-3">{r.land?.name || '-'}</td>
                <td className="py-2 pr-3">
                  {r.courses?.map((c: any) => c.course?.name).filter(Boolean).join(', ')}
                </td>
                <td className="py-2 pr-3">{fmtDT(r.Aktualisiert_Datum)}</td>
                <td className="py-2 pr-3">
                  <div className="flex gap-2">
                    <button
                      className="p-2 rounded-lg hover:bg-slate-100 text-slate-700"
                      title="Bearbeiten"
                      aria-label="Bearbeiten"
                      onClick={() => edit(r.id)}
                    >
                      <PencilIcon />
                    </button>
                    <button
                      className="p-2 rounded-lg hover:bg-rose-50 text-rose-600"
                      title="Löschen"
                      aria-label="Löschen"
                      onClick={() => del(r.id)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td className="py-4 text-slate-500" colSpan={7}>Keine Einträge.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex gap-2">
        <Button variant="ghost" onClick={() => load(Math.max(0, skip - 20))}>← Zurück</Button>
        <Button variant="ghost" onClick={() => load(skip + 20)}>Weiter →</Button>
      </div>

      {/* Edit Modal */}
      <EditStudentModal
        open={modalOpen}
        studentId={editingId}
        onClose={() => setModalOpen(false)}
        onSaved={() => load(skip)}
      />
    </div>
  );
}