import React from 'react';

export function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-slate-700 mb-1">{children}</label>;
}
export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-4 focus:ring-blue-100 ${props.className||''}`} />;
}
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`w-full rounded-xl border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 ${props.className||''}`} />;
}
export function Checkbox({ label, ...rest }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="inline-flex items-center gap-2">
      <input type="checkbox" {...rest} className="h-4 w-4 rounded border-slate-300" />
      <span className="text-sm text-slate-700">{label}</span>
    </label>
  );
}
export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary'|'ghost'|'danger' }) {
  const v = props.variant || 'primary';
  const styles = v==='primary' ? 'bg-blue-600 hover:bg-blue-700 text-white' : v==='danger' ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-slate-100 hover:bg-slate-200';
  return <button {...props} className={`rounded-xl px-4 py-2 text-sm font-medium shadow ${styles} ${props.className||''}`} />;
}