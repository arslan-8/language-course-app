import React, { useEffect, useMemo, useState } from 'react';
import { apiGetOptions, apiProposeOption, apiFindStudent, apiUpsertStudent } from '../lib/api';
import { Button, Checkbox, Label, Select, TextInput } from './Input';
import { useToast } from './Toast';
import EditStudentModal from './EditStudentModal';
import Loader from './Loader';

type Field = {
  id: number;
  key: string;
  label: string;
  type: 'text' | 'date' | 'tel' | 'checkbox' | 'select';
  required: boolean;
  order: number;
  optionGroup?: string | null;
  active: boolean;
};

export default function StudentForm({ fields }: { fields: Field[] }) {
  const toast = useToast();
  const [form, setForm] = useState<Record<string, any>>({});
  const [options, setOptions] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [optsLoading, setOptsLoading] = useState(false);

  // EDIT MODAL STATE (open when duplicate)
  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const selectFields = useMemo(
    () => fields.filter((f) => f.type === 'select' && f.optionGroup),
    [fields]
  );

  // Load select options
  useEffect(() => {
    (async () => {
      try {
        setOptsLoading(true);
        const map: Record<string, string[]> = {};
        for (const f of selectFields) {
          const group = f.optionGroup!;
          const list = await apiGetOptions(group);
          map[group] = list.map((i: any) => i.value);
        }
        setOptions(map);
      } catch (e: any) {
        toast.push({ type: 'error', text: e.message });
      } finally {
        setOptsLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectFields.length]);

  function onChange(key: string, value: any) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function propose(group: string) {
    const value = prompt(`Neuen Wert für "${group}" eingeben:`)?.trim();
    if (!value) return;
    try {
      await apiProposeOption(group, value);
      toast.push({ type: 'success', text: 'Vorschlag gesendet (wartet auf Freigabe)' });
    } catch (e: any) {
      toast.push({ type: 'error', text: e.message });
    }
  }

  async function checkDuplicateAndSubmit() {
    const coreKeys = ['Nachname', 'Vorname', 'Geburtsdatum'];
    for (const k of coreKeys) {
      if (!form[k] || String(form[k]).trim() === '') {
        toast.push({ type: 'error', text: `${k} ist erforderlich` });
        return;
      }
    }

    try {
      setBusy(true);
      const found = await apiFindStudent({
        Nachname: form['Nachname'],
        Vorname: form['Vorname'],
        Geburtsdatum: form['Geburtsdatum'],
      });

      if (found.exists) {
        toast.push({ type: 'info', text: 'Eintrag existiert bereits – bitte bearbeiten.' });
        setEditId(found.studentId);
        setEditOpen(true);
        return;
      }

      // Create minimal record (backend only persists the three core fields)
      await apiUpsertStudent({
        Nachname: form['Nachname'],
        Vorname: form['Vorname'],
        Geburtsdatum: form['Geburtsdatum'],
      });

      toast.push({ type: 'success', text: 'Erfolgreich gespeichert' });
      setForm({});
    } catch (e: any) {
      const msg = e.details?.fieldErrors ? 'Validierungsfehler' : e.message;
      toast.push({ type: 'error', text: msg });
    } finally {
      setBusy(false);
    }
  }

  function renderField(f: Field) {
    if (!f.active) return null;
    const key = f.key;
    const label = f.label + (f.required ? ' *' : '');
    const common = {
      value: form[key] ?? (f.type === 'checkbox' ? false : ''),
      onChange: (e: any) => onChange(key, f.type === 'checkbox' ? e.target.checked : e.target.value),
    };

    if (f.type === 'select') {
      const group = f.optionGroup!;
      const isMulti = key === 'Kurs' || key === 'VorherigerKurs';
      const values = options[group] ?? [];
      if (isMulti) {
        const selected: string[] = form[key] ?? [];
        return (
          <div key={key} className="space-y-1">
            <Label>{label}</Label>
            <div className="flex flex-wrap gap-2">
              <Select
                multiple
                value={selected}
                onChange={(e: any) => {
                  const arr = Array.from(e.target.selectedOptions).map((o: any) => o.value);
                  onChange(key, arr);
                }}
              >
                {values.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
              <Button type="button" variant="ghost" onClick={() => propose(group)}>
                + Neu
              </Button>
            </div>
          </div>
        );
      }
      return (
        <div key={key} className="space-y-1">
          <Label>{label}</Label>
          <div className="flex gap-2">
            <Select value={common.value} onChange={common.onChange}>
              <option value="">– auswählen –</option>
              {values.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </Select>
            <Button type="button" variant="ghost" onClick={() => propose(group)}>
              + Neu
            </Button>
          </div>
        </div>
      );
    }

    if (f.type === 'checkbox') {
      return (
        <div key={key} className="space-y-1">
          <Checkbox label={label} checked={!!common.value} onChange={common.onChange} />
        </div>
      );
    }

    const type = f.type === 'date' ? 'date' : f.type === 'tel' ? 'tel' : 'text';
    return (
      <div key={key} className="space-y-1">
        <Label>{label}</Label>
        <TextInput type={type} {...common} placeholder={f.type === 'date' ? 'YYYY-MM-DD' : f.label} />
      </div>
    );
  }

  return (
    <>
      {(busy || optsLoading) && <Loader />}
      <div className="bg-white rounded-2xl shadow p-6">
        <h2 className="text-2xl font-semibold text-slate-800 mb-4">Kursanmeldung</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields
            .slice()
            .sort((a, b) => a.order - b.order)
            .map(renderField)}
        </div>
        <div className="mt-6 flex gap-2">
          <Button onClick={checkDuplicateAndSubmit}>Absenden</Button>
          <Button variant="ghost" onClick={() => setForm({})}>
            Zurücksetzen
          </Button>
        </div>
        <p className="text-xs text-slate-500 mt-3">* Pflichtfeld</p>
      </div>

      {/* Edit modal appears if the composite key already exists */}
      <EditStudentModal
        open={editOpen}
        studentId={editId}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false);
          setForm({});
        }}
      />
    </>
  );
}