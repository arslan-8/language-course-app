import React, { useEffect, useMemo, useState } from 'react';
import { apiGetOptions, apiListStudents, apiListActiveFields } from '../lib/api';
import { Button, Label, Select, TextInput } from './Input';
import { useToast } from './Toast';
import EditStudentModal from './EditStudentModal';
import Loader from './Loader';

type Student = {
  id: number;
  Nachname?: string;
  Vorname?: string;
  Geburtsdatum?: string;
  Adresse?: string | null;
  Telefon?: string | null;
  WhatsApp?: string | null;
  Etikett?: string | null;
  Kontakt?: string | null;
  FotoFehlt?: boolean;
  ErlaubnisDatum?: string | null;
  Bilderlaubnis?: boolean;
  DatenschutzErlaubnis?: boolean;
  Aktualisiert_Datum?: string;
  land?: { name?: string | null } | null;
  courses?: { course?: { name?: string } }[];
};

type FieldDef = {
  key: string; label: string; type: 'text'|'date'|'tel'|'checkbox'|'select';
  required: boolean; order: number; optionGroup?: string | null; active: boolean;
};

function FilterIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 .8 1.6l-5.6 7.47V19a1 1 0 0 1-1.45.9l-3-1.5A1 1 0 0 1 10 17v-2.93L4.2 5.6A1 1 0 0 1 3 5z" />
    </svg>
  );
}
function PencilIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}

const fmtDT = (x?: string) =>
  x ? new Date(x).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '—';

export default function StudentListPublic() {
  const toast = useToast();
  const [rows, setRows] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  // dynamic fields
  const [fields, setFields] = useState<FieldDef[]>([]);
  const [optionsMap, setOptionsMap] = useState<Record<string, string[]>>({}); // group -> values

  // UI filter state
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // dynamic filter state per field
  const [fText, setFText] = useState<Record<string, string>>({});
  const [fSelect, setFSelect] = useState<Record<string, string>>({});
  const [fCheck, setFCheck] = useState<Record<string, 'any'|'true'|'false'>>({});
  const [fDateFrom, setFDateFrom] = useState<Record<string, string>>({});
  const [fDateTo, setFDateTo] = useState<Record<string, string>>({});

  // always-on updatedAt filter
  const [updFrom, setUpdFrom] = useState('');
  const [updTo, setUpdTo] = useState('');

  // edit modal
  const [editingId, setEditingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  async function load() {
    try {
      setLoading(true);

      // 1) students
      const list: Student[] = await apiListStudents(0, 500);
      setRows(list);

      // 2) fields
      const rawDefs = (await apiListActiveFields())
        .filter((f: any) => f.active) // only active
        .sort((a: any, b: any) => a.order - b.order);

      // Normalize / assert types coming from the API so they match FieldDef
      const defs: FieldDef[] = rawDefs.map((f: any) => ({
        key: f.key,
        label: f.label,
        type: (f.type as FieldDef['type']) || 'text',
        required: Boolean(f.required),
        order: Number(f.order),
        optionGroup: f.optionGroup ?? null,
        active: Boolean(f.active),
      }));

      setFields(defs);

      // 3) gather select option groups and fetch options
      const groups = Array.from(new Set(defs.filter(f => f.type === 'select')
        .map(f => (f.optionGroup || f.key))));
      const map: Record<string, string[]> = {};
      for (const g of groups) {
        if (!g) continue;
        try {
          const items = await apiGetOptions(g);
          map[g] = items.filter((it: any) => it.active && !it.pending).map((it: any) => it.value);
        } catch {
          map[g] = [];
        }
      }
      setOptionsMap(map);

    } catch (e: any) {
      toast.push({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-line */ }, []);

  function resetFilters() {
    setSearch('');
    setFText({}); setFSelect({}); setFCheck({});
    setFDateFrom({}); setFDateTo({});
    setUpdFrom(''); setUpdTo('');
  }

  // apply filters
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();

    return rows.filter((r) => {
      // global search across name/land/course
      if (s) {
        const inGlobal =
          `${r.Nachname ?? ''} ${r.Vorname ?? ''}`.toLowerCase().includes(s) ||
          (r.land?.name ?? '').toLowerCase().includes(s) ||
          (r.courses ?? []).some((c) => (c.course?.name ?? '').toLowerCase().includes(s));
        if (!inGlobal) return false;
      }

      // dynamic per-field filters
      for (const f of fields) {
        const key = f.key;

        // value extractor by key (maps relations where needed)
        const getValue = (): any => {
          if (key === 'Land') return r.land?.name ?? '';
          if (key === 'Kurs') return (r.courses ?? []).map((c) => c.course?.name).filter(Boolean) as string[];
          return (r as any)[key];
        };

        if (f.type === 'select') {
          const sel = fSelect[key] ?? '';
          if (sel) {
            if (key === 'Kurs') {
              const arr = getValue() as string[];
              if (!arr.includes(sel)) return false;
            } else {
              const v = String(getValue() ?? '');
              if (v !== sel) return false;
            }
          }
        } else if (f.type === 'checkbox') {
          const want = fCheck[key] ?? 'any';
          if (want !== 'any') {
            const v = Boolean(getValue());
            if (v !== (want === 'true')) return false;
          }
        } else if (f.type === 'date') {
          const from = fDateFrom[key], to = fDateTo[key];
          const v = String(getValue() ?? '').slice(0,10);
          if (from && (!v || v < from)) return false;
          if (to && (!v || v > to)) return false;
        } else {
          // text/tel: substring match
          const q = (fText[key] ?? '').trim().toLowerCase();
          if (q) {
            const v = String(getValue() ?? '').toLowerCase();
            if (!v.includes(q)) return false;
          }
        }
      }

      // always-present UpdatedAt range
      const upd = String(r.Aktualisiert_Datum ?? '').slice(0,10);
      if (updFrom && (!upd || upd < updFrom)) return false;
      if (updTo && (!upd || upd > updTo)) return false;

      return true;
    });
  }, [rows, fields, search, fSelect, fCheck, fText, fDateFrom, fDateTo, updFrom, updTo]);

  function openEdit(id: number) {
    setEditingId(id);
    setModalOpen(true);
  }

  // helpers to render controls by field type
  function renderFilterControl(f: FieldDef) {
    const key = f.key;
    if (f.type === 'select') {
      const group = f.optionGroup || f.key;
      const opts = optionsMap[group] || [];
      return (
        <div key={key}>
          <Label>{f.label}</Label>
          <Select value={fSelect[key] ?? ''} onChange={(e) => setFSelect({ ...fSelect, [key]: e.target.value })}>
            <option value="">Alle</option>
            {opts.map((o) => <option key={o} value={o}>{o}</option>)}
          </Select>
        </div>
      );
    }
    if (f.type === 'checkbox') {
      return (
        <div key={key}>
          <Label>{f.label}</Label>
          <Select value={fCheck[key] ?? 'any'} onChange={(e) => setFCheck({ ...fCheck, [key]: e.target.value as any })}>
            <option value="any">Beliebig</option>
            <option value="true">Ja</option>
            <option value="false">Nein</option>
          </Select>
        </div>
      );
    }
    if (f.type === 'date') {
      return (
        <div key={key} className="grid grid-cols-2 gap-3">
          <div>
            <Label>{f.label} ab</Label>
            <TextInput type="date" value={fDateFrom[key] ?? ''} onChange={(e) => setFDateFrom({ ...fDateFrom, [key]: e.target.value })} />
          </div>
          <div>
            <Label>{f.label} bis</Label>
            <TextInput type="date" value={fDateTo[key] ?? ''} onChange={(e) => setFDateTo({ ...fDateTo, [key]: e.target.value })} />
          </div>
        </div>
      );
    }
    // text/tel
    return (
      <div key={key}>
        <Label>{f.label}</Label>
        <TextInput value={fText[key] ?? ''} onChange={(e) => setFText({ ...fText, [key]: e.target.value })} />
      </div>
    );
  }

  // Only render filters we can map from Student (skip ones not in DB view e.g., 'VorherigerKurs')
  const filterable = fields.filter(f => {
    if (f.key === 'VorherigerKurs') return false; // not part of Student listing shape
    return true;
  });

  return (
    <div className="bg-white rounded-2xl shadow p-6 relative">
      {loading && <Loader />}

      {/* Search + filter bar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex-1">
          <Label>Suche</Label>
          <TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nachname, Vorname, Land oder Kurs" />
        </div>
        <div className="md:self-end">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-800"
            aria-expanded={showFilters}
            aria-controls="filter-panel"
            title="Filter"
          >
            <FilterIcon />
            Filter
          </button>
        </div>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div id="filter-panel" className="mt-4 rounded-xl border border-slate-200 p-4 bg-slate-50">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filterable.map(renderFilterControl)}
            {/* Always present: Aktualisiert am */}
            <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1">
                <Label>Aktualisiert am ab</Label>
                <TextInput type="date" value={updFrom} onChange={(e) => setUpdFrom(e.target.value)} />
              </div>
              <div className="md:col-span-1">
                <Label>Aktualisiert am bis</Label>
                <TextInput type="date" value={updTo} onChange={(e) => setUpdTo(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => setShowFilters(false)}>Anwenden</Button>
            <Button variant="ghost" onClick={resetFilters}>Zurücksetzen</Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="mt-6 overflow-auto">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm text-slate-600">{loading ? 'Laden…' : `${filtered.length} Einträge angezeigt`}</div>
        </div>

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
            {filtered.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="py-2 pr-3">{r.Nachname}</td>
                <td className="py-2 pr-3">{r.Vorname}</td>
                <td className="py-2 pr-3">{String(r.Geburtsdatum ?? '').slice(0, 10)}</td>
                <td className="py-2 pr-3">{r.land?.name || '-'}</td>
                <td className="py-2 pr-3">{(r.courses ?? []).map((c) => c.course?.name).filter(Boolean).join(', ')}</td>
                <td className="py-2 pr-3">{fmtDT(r.Aktualisiert_Datum)}</td>
                <td className="py-2 pr-3">
                  <button
                    className="p-2 rounded-lg hover:bg-slate-100 text-slate-700"
                    title="Bearbeiten"
                    onClick={() => { setEditingId(r.id); setModalOpen(true); }}
                    aria-label="Bearbeiten"
                  >
                    <PencilIcon />
                  </button>
                </td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr><td className="py-6 text-slate-500" colSpan={7}>Keine passenden Einträge gefunden.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      <EditStudentModal
        open={modalOpen}
        studentId={editingId}
        onClose={() => setModalOpen(false)}
        onSaved={() => load()}
      />
    </div>
  );
}