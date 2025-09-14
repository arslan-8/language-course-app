import React, { useEffect, useMemo, useState } from 'react';
import {
  apiAdminFields,
  apiAdminUpsertField,
  apiAdminDeleteField,
  apiGetOptions,
  apiProposeOption,
  apiAdminApproveOption,
  apiAdminDeleteOption,
} from '../lib/api';
import { Button, Label, Select, TextInput } from './Input';
import { useToast } from './Toast';
import Loader from './Loader';

const TYPES = ['text', 'date', 'tel', 'checkbox', 'select'];
const CORE = new Set(['Nachname', 'Vorname', 'Geburtsdatum']);

type Field = {
  id: number;
  key: string;
  label: string;
  type: string;
  required: boolean;
  order: number;
  optionGroup?: string | null;
  active: boolean;
};

type OptionItem = { id: number; group: string; value: string; active: boolean; pending: boolean };

// Icons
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

export default function AdminFieldManager() {
  const toast = useToast();
  const [list, setList] = useState<Field[]>([]);
  const [form, setForm] = useState({
    key: '',
    label: '',
    type: 'text',
    required: false,
    order: 0,
    active: true,
  });

  // Busy flags for loader
  const [busySave, setBusySave] = useState(false);
  const [busyOrder, setBusyOrder] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);

  // Inline options editor state (for select groups)
  const [groupOptions, setGroupOptions] = useState<OptionItem[]>([]);
  const [newOption, setNewOption] = useState('');

  const load = async () => setList(await apiAdminFields());
  useEffect(() => { load().catch(() => {}); }, []);

  function onChange(k: string, v: any) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }
  function resetForm() {
    setForm({ key: '', label: '', type: 'text', required: false, order: 0, active: true });
    setGroupOptions([]);
    setNewOption('');
  }

  // Save/Update
  async function save() {
    try {
      setBusySave(true);
      const key = form.key.trim();
      const payload = {
        key,
        label: form.label.trim(),
        type: form.type as any,
        required: Boolean(form.required),
        order: Number(form.order || 0),
        // 👇 auto-bind select options to the field's key
        optionGroup: form.type === 'select' ? (key || undefined) : undefined,
        active: Boolean(form.active),
      };
      if (!payload.key || !payload.label) {
        toast.push({ type: 'error', text: 'Key und Label sind erforderlich' }); return;
      }
      if (payload.type === 'select' && !payload.key) {
        toast.push({ type: 'error', text: 'Bitte zuerst einen Key für das Feld angeben' }); return;
      }
      await apiAdminUpsertField(payload);
      toast.push({ type: 'success', text: 'Feld gespeichert' });
      await load();
    } catch (e:any) {
      toast.push({ type: 'error', text: e.message });
    } finally { setBusySave(false); }
  }

  // Delete
  async function remove(key: string) {
    if (CORE.has(key)) { toast.push({ type: 'error', text: 'Kernfelder können nicht gelöscht werden' }); return; }
    try {
      setBusySave(true);
      await apiAdminDeleteField(key);
      toast.push({ type: 'success', text: 'Feld gelöscht' });
      await load();
    } catch (e:any) {
      toast.push({ type: 'error', text: e.message });
    } finally { setBusySave(false); }
  }

  // Edit
  async function editField(f: Field) {
    setForm({
      key: f.key, label: f.label, type: f.type, required: f.required,
      order: f.order, active: f.active,
    });
    if (f.type === 'select') {
      await loadGroupOptions(f.optionGroup || f.key);
    } else {
      setGroupOptions([]);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Drag & drop
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  function moveItem(arr: Field[], from: number, to: number) {
    const copy = arr.slice(); const [moved] = copy.splice(from, 1); copy.splice(to, 0, moved); return copy;
  }
  async function persistOrder(newList: Field[]) {
    try {
      setBusyOrder(true);
      const ordered = newList.map((f, idx) => ({ ...f, order: idx + 1 }));
      setList(ordered); // optimistic
      for (const f of ordered) {
        await apiAdminUpsertField({
          key: f.key, label: f.label, type: f.type as any, required: f.required,
          order: f.order,
          optionGroup: f.type === 'select' ? (f.optionGroup || f.key) : undefined,
          active: f.active,
        });
      }
      toast.push({ type: 'success', text: 'Reihenfolge gespeichert' });
    } catch (e:any) {
      toast.push({ type: 'error', text: e.message || 'Fehler beim Speichern der Reihenfolge' });
      await load();
    } finally { setBusyOrder(false); }
  }
  const sorted = useMemo(() => list.slice().sort((a,b)=>a.order-b.order), [list]);
  function onDropRow(toIndex: number) {
    if (dragIndex === null || dragIndex === toIndex) return;
    const newList = moveItem(sorted, dragIndex, toIndex);
    setDragIndex(null);
    persistOrder(newList);
  }

  // Options editor
  async function loadGroupOptions(group: string) {
    try {
      setLoadingOptions(true);
      const items = await apiGetOptions(group);
      setGroupOptions(items);
    } catch (e:any) {
      toast.push({ type: 'error', text: e.message });
    } finally { setLoadingOptions(false); }
  }

  // When Typ=select and a key exists, use key as group
  const currentGroup = form.type === 'select' ? (form.key || '').trim() : '';
  useEffect(() => {
    if (currentGroup) loadGroupOptions(currentGroup);
    else setGroupOptions([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.type, form.key]);

  async function addOption() {
    const group = currentGroup;
    const value = newOption.trim();
    if (!group) {
      toast.push({ type: 'error', text: 'Bitte zuerst den Feld-Key setzen (Gruppe = Key)' });
      return;
    }
    if (!value) return;
    try {
      const created = await apiProposeOption(group, value);
      if (created.pending) await apiAdminApproveOption(created.id);
      setNewOption('');
      await loadGroupOptions(group);
      toast.push({ type: 'success', text: 'Option hinzugefügt' });
    } catch (e:any) { toast.push({ type: 'error', text: e.message }); }
  }
  async function deleteOption(opt: OptionItem) {
    try { await apiAdminDeleteOption(opt.id); await loadGroupOptions(opt.group); }
    catch (e:any) { toast.push({ type: 'error', text: e.message }); }
  }

  return (
    <div className="bg-white rounded-2xl shadow p-6 relative">
      {(busySave || busyOrder || loadingOptions) && <Loader />}

      <h3 className="text-xl font-semibold mb-4">Formularfelder verwalten</h3>

      {/* Editor */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
        <div>
          <Label>Key*</Label>
          <TextInput value={form.key} onChange={(e)=>onChange('key', e.target.value)} placeholder="Interner Schlüssel (z. B. Kurs)" disabled={CORE.has(form.key)} />
        </div>
        <div>
          <Label>Label*</Label>
          <TextInput value={form.label} onChange={(e)=>onChange('label', e.target.value)} placeholder="Anzeigename (z. B. Kurs)" />
        </div>
        <div>
          <Label>Typ*</Label>
          <Select value={form.type} onChange={(e)=>onChange('type', e.target.value)} disabled={CORE.has(form.key)}>
            {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </Select>
        </div>
        <div>
          <Label>Pflichtfeld</Label>
          <Select value={String(form.required)} onChange={(e)=>onChange('required', e.target.value==='true')} disabled={CORE.has(form.key)}>
            <option value="false">nein</option><option value="true">ja</option>
          </Select>
        </div>
        <div>
          <Label>Reihenfolge</Label>
          <TextInput type="number" value={form.order} onChange={(e)=>onChange('order', e.target.value)} />
        </div>
        <div>
          <Label>Aktiv</Label>
          <Select value={String(form.active)} onChange={(e)=>onChange('active', e.target.value==='true')}>
            <option value="true">ja</option><option value="false">nein</option>
          </Select>
        </div>
      </div>

      {/* Inline options editor (Typ=select) */}
      {form.type === 'select' && (
        <div className="mb-6 rounded-xl border border-slate-200 p-4 bg-slate-50">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-sm text-slate-700">
              Optionen für Gruppe: <span className="font-medium">{currentGroup || '—'}</span>
            </div>
            <div className="flex gap-2">
              <TextInput
                value={newOption}
                onChange={(e)=>setNewOption(e.target.value)}
                placeholder={currentGroup ? 'Neue Option…' : 'Key zuerst setzen'}
                disabled={!currentGroup}
              />
              <Button onClick={addOption} title="Option hinzufügen" disabled={!currentGroup}>+ Hinzufügen</Button>
            </div>
          </div>

          <div className="mt-3">
            {loadingOptions ? (
              <div className="text-sm text-slate-500">Lade Optionen…</div>
            ) : !currentGroup ? (
              <div className="text-sm text-slate-500">Bitte zuerst den Feld-Key festlegen.</div>
            ) : groupOptions.length === 0 ? (
              <div className="text-sm text-slate-500">Keine Optionen vorhanden.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {groupOptions.map(opt => (
                  <span key={opt.id} className="inline-flex items-center gap-2 rounded-full px-3 py-1 border border-slate-300 bg-white text-slate-800 text-sm" title={opt.group}>
                    {opt.value}
                    <button className="text-slate-500 hover:text-rose-600" onClick={()=>deleteOption(opt)} aria-label={`Option ${opt.value} löschen`}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Hinweis: Bei <span className="font-medium">select</span> wird die Options-Gruppe automatisch auf den <span className="font-medium">Key</span> des Feldes gesetzt.
          </p>
        </div>
      )}

      <div className="flex gap-2 mb-6">
        <Button onClick={save}>Speichern / Aktualisieren</Button>
        <Button variant="ghost" onClick={resetForm}>Neu</Button>
      </div>

      {/* Table with drag handles + icon actions */}
      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-600">
              <th className="py-2 pr-3 w-10">↕︎</th>
              <th className="py-2 pr-3">Key</th>
              <th className="py-2 pr-3">Label</th>
              <th className="py-2 pr-3">Typ</th>
              <th className="py-2 pr-3">Pflicht</th>
              <th className="py-2 pr-3">Order</th>
              <th className="py-2 pr-3">Gruppe</th>
              <th className="py-2 pr-3">Aktiv</th>
              <th className="py-2 pr-3">Aktion</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((f, idx) => {
              const groupLabel = f.type === 'select' ? (f.optionGroup || f.key) : '-';
              return (
                <tr
                  key={f.key}
                  className={`border-t ${dragIndex === idx ? 'opacity-60' : ''}`}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDropRow(idx)}
                >
                  <td className="py-2 pr-3 cursor-grab select-none" title="Ziehen zum Sortieren">⋮⋮</td>
                  <td className="py-2 pr-3">{f.key}</td>
                  <td className="py-2 pr-3">{f.label}</td>
                  <td className="py-2 pr-3">{f.type}</td>
                  <td className="py-2 pr-3">{f.required ? 'ja' : 'nein'}</td>
                  <td className="py-2 pr-3">{f.order}</td>
                  <td className="py-2 pr-3">{groupLabel}</td>
                  <td className="py-2 pr-3">{f.active ? 'ja' : 'nein'}</td>
                  <td className="py-2 pr-3">
                    <div className="flex gap-2">
                      <button
                        className="p-2 rounded-lg hover:bg-slate-100 text-slate-700"
                        title="Bearbeiten"
                        aria-label="Bearbeiten"
                        onClick={() => editField(f)}
                      >
                        <PencilIcon />
                      </button>
                      <button
                        className="p-2 rounded-lg hover:bg-rose-50 text-rose-600"
                        title="Löschen"
                        aria-label="Löschen"
                        onClick={() => remove(f.key)}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr><td className="py-4 text-slate-500" colSpan={9}>Keine Felder.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Tipp: Reihenfolge per Ziehen &amp; Ablegen ändern. Die Änderung gilt sofort für <span className="font-medium">Neue Anmeldung</span>.
      </p>
    </div>
  );
}