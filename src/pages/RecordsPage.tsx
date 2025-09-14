import React from 'react';
import StudentListPublic from '../components/StudentListPublic';

export default function RecordsPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-900">Alle Einträge</h1>
      </div>
      <StudentListPublic />
    </div>
  );
}