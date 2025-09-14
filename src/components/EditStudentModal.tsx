import React, { useEffect, useMemo, useState } from 'react';
import {
  apiGetOptions,
  apiGetStudent,
  apiPublicFields,
  apiProposeOption,
  apiUpsertStudent,
} from '../lib/api';
import { Button, Checkbox, Label, Select, TextInput } from './Input';
import { useToast } from './Toast';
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

function isoToYMD(s?: string | null) {
  if (!s) return '';
  return String(s).slice(0, 10);
}

export default function EditStudentModal({
  open,
  studentId,
  onClose,
  onSaved,
}: {
  open: boolean;
  studentId: number | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [fields, setFields] = useState<Field[]>([]);
  const [options, setOptions] = useState<Record<string, string[]>>({});
  const [form, setForm] = useState<Record<string, any>>({});

  const selectFields = useMemo(
    () => fields.filter((f) => f.type === 'select' && f.optionGroup),
    [fields]
  );

  // Load field definitions + options
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        setLoading(true);
        const f = await apiPublicFields();
        setFields(f);
        const map: Record<string, string[]> = {};
        for (const fd of f.filter((x: Field) => x.type === 'select' && x.optionGroup)) {
          const group = fd.optionGroup!;
          const list = await apiGetOptions(group);
          map[group] = list.map((i: any) => i.value);
        }
        setOptions(map);
      } catch (e: any) {
        toast.push({ type: 'error', text: e.message });
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Load student data
  useEffect(() => {
    if (!open || !studentId) return;
    (async () => {
      try {
        setLoading(true);
        const s = await apiGetStudent(studentId);
        const base: Record<string, any> = {
          Nachname: s.Nachname,
          Vorname: s.Vorname,
          Geburtsdatum: isoToYMD(s.Geburtsdatum),
          Adresse: s.Adresse || '',
          Telefon: s.Telefon || '',
          WhatsApp: s.WhatsApp || '',
          Etikett: s.Etikett || '',
          Kontakt: s.Kontakt || '',
          FotoFehlt: Boolean(s.FotoFehlt),
          ErlaubnisDatum: isoToYMD(s.ErlaubnisDatum),
          Bilderlaubnis: Boolean(s.Bilderlaubnis),
          Datenschutzerlaubnis: Boolean(s.DatenschutzErlaubnis), // accept both keys
          DatenschutzErlaubnis: Boolean(s.DatenschutzErlaubnis),
          Land: s.land?.name || '',
          Kurs: (s.courses ?? []).map((c: any) => c.course?.name).filter(Boolean),
          VorherigerKurs: [],
        };
        setForm(base);
      } catch (e: any) {
        toast.push({ type: 'error', text: e.message });
      } finally {
        setLoading(false);
      }
    })();
  }, [open, studentId]); // eslint-disable-line react-hooks/exhaustive-deps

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

  async function save() {
    if (!form.Nachname || !form.Vorname || !form.Geburtsdatum) {
      toast.push({ type: 'error', text: 'Nachname, Vorname und Geburtsdatum sind erforderlich.' });
      return;
    }
    try {
      setLoading(true);
      const payload: any = { ...form };
      // Normalize consent key spelling
      if (payload.Datenschutzerlaubnis !== undefined && payload.DatenschutzErlaubnis === undefined) {
        payload.DatenschutzErlaubnis = payload.Datenschutzerlaubnis;
      }
      await apiUpsertStudent(payload);
      toast.push({ type: 'success', text: 'Aktualisiert' });
      onSaved();
      onClose();
    } catch (e: any) {
      const msg = e.details?.fieldErrors ? 'Validierungsfehler' : e.message;
      toast.push({ type: 'error', text: msg });
    } finally {
      setLoading(false);
    }
  }

  function renderField(f: Field) {
    if (!f.active) return null;
    const key = f.key;
    const label = f.label + (f.required ? ' *' : '');
    const disabledCore = key === 'Nachname' || key === 'Vorname' || key === 'Geburtsdatum';

    if (f.type === 'select') {
      const group = f.optionGroup!;
      const values = options[group] ?? [];
      const isMulti = key === 'Kurs' || key === 'VorherigerKurs';
      if (isMulti) {
        const selected: string[] = form[key] ?? [];
        return (
          <div key={key} className="space-y-1">
            <Label>{label}</Label>
            <div className="flex gap-2">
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
            <Select
              disabled={disabledCore}
              value={form[key] ?? ''}
              onChange={(e: any) => onChange(key, e.target.value)}
            >
              <option value="">– auswählen –</option>
              {values.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </Select>
            {!disabledCore && (
              <Button type="button" variant="ghost" onClick={() => propose(group)}>
                + Neu
              </Button>
            )}
          </div>
        </div>
      );
    }

    if (f.type === 'checkbox') {
      return (
        <div key={key} className="space-y-1">
          <Checkbox
            label={label}
            checked={!!form[key]}
            onChange={(e: any) => onChange(key, e.target.checked)}
          />
        </div>
      );
    }

    const type = f.type === 'date' ? 'date' : f.type === 'tel' ? 'tel' : 'text';
    return (
      <div key={key} className="space-y-1">
        <Label>{label}</Label>
        <TextInput
          type={type}
          value={form[key] ?? ''}
          onChange={(e: any) => onChange(key, e.target.value)}
          placeholder={f.type === 'date' ? 'YYYY-MM-DD' : f.label}
          disabled={disabledCore}
        />
      </div>
    );
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4">
      {loading && <Loader />}
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-xl p-6 relative">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-slate-900">Eintrag bearbeiten</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-700">
            ✕
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-auto pr-1">
          {fields
            .slice()
            .sort((a, b) => a.order - b.order)
            .map(renderField)}
        </div>
        <div className="mt-6 flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Abbrechen
          </Button>
          <Button onClick={save} disabled={loading}>
            {loading ? 'Speichern…' : 'Speichern'}
          </Button>
        </div>
        <p className="text-xs text-slate-500 mt-3">
          Hinweis: <span className="font-medium">Nachname</span>,{' '}
          <span className="font-medium">Vorname</span> und{' '}
          <span className="font-medium">Geburtsdatum</span> identifizieren den Datensatz und sind nicht änderbar.
        </p>
      </div>
    </div>
  );
}