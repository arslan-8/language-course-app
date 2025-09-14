import React from 'react';
import AdminDropdownManager from '../components/AdminDropdownManager';
import AdminFieldManager from '../components/AdminFieldManager';
import StudentTable from '../components/StudentTable';
import { Button } from '../components/Input';
import { logout } from '../lib/api';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast';

export default function AdminPage() {
  const nav = useNavigate();
  const toast = useToast();

  function doLogout() {
    logout();
    toast.push({ type: 'success', text: 'Abgemeldet' });
    nav('/login', { replace: true }); // send to login; /admin is protected by RequireAuth
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
        <Button variant="ghost" onClick={doLogout}>Logout</Button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <AdminDropdownManager />
        <AdminFieldManager />
        <StudentTable />
      </div>
    </div>
  );
}