import React, { useState } from 'react';
import { apiLogin, setToken } from '../lib/api';
import { Button, Label, TextInput } from '../components/Input';
import { useToast } from '../components/Toast';
import { useNavigate, useLocation } from 'react-router-dom';
import Loader from '../components/Loader';

export default function LoginPage() {
  const toast = useToast();
  const nav = useNavigate();
  const location = useLocation() as any;

  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('admin123');
  const [busy, setBusy] = useState(false);

  async function submit() {
    try {
      setBusy(true);
      const res = await apiLogin(email, password);
      setToken(res.token);
      toast.push({ type: 'success', text: 'Angemeldet' });
      const to = location.state?.from?.pathname || '/admin';
      nav(to, { replace: true });
    } catch (e: any) {
      toast.push({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') submit();
  }

  return (
    <>
      {busy && <Loader />}
      <div className="min-h-[80vh] grid place-items-center px-4">
        <div className="w-full max-w-md bg-white p-6 rounded-2xl shadow">
          <h2 className="text-2xl font-semibold text-slate-800 mb-4">Admin Login</h2>
          <div className="space-y-3">
            <div>
              <Label>Email</Label>
              <TextInput value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" onKeyDown={onKey} />
            </div>
            <div>
              <Label>Passwort</Label>
              <TextInput type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" onKeyDown={onKey} />
            </div>
            <Button className="w-full mt-2" onClick={submit}>Login</Button>
          </div>
        </div>
      </div>
    </>
  );
}