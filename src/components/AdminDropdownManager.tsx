import React, { useEffect, useState } from 'react';
import { apiAdminApproveOption, apiAdminDeleteOption, apiAdminPendingOptions } from '../lib/api';
import { Button } from './Input';
import { useToast } from './Toast';

export default function AdminDropdownManager() {
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const load = async () => setItems(await apiAdminPendingOptions());

  useEffect(() => { load().catch(()=>{}); }, []);

  async function approve(id: number) {
    try {
      await apiAdminApproveOption(id);
      toast.push({ type:'success', text:'Option freigegeben' });
      await load();
    } catch (e:any) { toast.push({ type:'error', text:e.message }); }
  }
  async function del(id: number) {
    try {
      await apiAdminDeleteOption(id);
      toast.push({ type:'success', text:'Option gelöscht' });
      await load();
    } catch (e:any) { toast.push({ type:'error', text:e.message }); }
  }

  return (
    <div className="bg-white rounded-2xl shadow p-6">
      <h3 className="text-xl font-semibold mb-4">Ausstehende Optionsvorschläge</h3>
      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-600">
              <th className="py-2 pr-4">Gruppe</th>
              <th className="py-2 pr-4">Wert</th>
              <th className="py-2 pr-4">Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {items.map(i => (
              <tr key={i.id} className="border-t">
                <td className="py-2 pr-4">{i.group}</td>
                <td className="py-2 pr-4">{i.value}</td>
                <td className="py-2 pr-4 flex gap-2">
                  <Button onClick={() => approve(i.id)}>Freigeben</Button>
                  <Button variant="danger" onClick={() => del(i.id)}>Löschen</Button>
                </td>
              </tr>
            ))}
            {items.length===0 && <tr><td className="py-4 text-slate-500" colSpan={3}>Keine ausstehenden Vorschläge.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}