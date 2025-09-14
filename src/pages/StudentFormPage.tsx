import React, { useEffect, useState } from 'react';
import { apiPublicFields } from '../lib/api';
import StudentForm from '../components/StudentForm';
import { useToast } from '../components/Toast';

export default function StudentFormPage() {
  const toast = useToast();
  const [fields, setFields] = useState<any[]>([]);
  useEffect(()=>{ apiPublicFields().then(setFields).catch((e)=>toast.push({type:'error', text:e.message})); },[]);
  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Sprachkurs Registrierung</h1>
        <p className="text-slate-600 mt-2">Bitte füllen Sie das Formular aus. Sie können neue Dropdown-Werte vorschlagen.</p>
      </div>
      <StudentForm fields={fields} />
    </div>
  );
}