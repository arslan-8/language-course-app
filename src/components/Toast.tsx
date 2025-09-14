import React, { createContext, useContext, useState, useCallback } from 'react';

type Toast = { id: number; text: string; type: 'success'|'error'|'info' };
const ToastCtx = createContext<{ push: (t: Omit<Toast,'id'>) => void }>({ push: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast,'id'>) => {
    const id = Date.now()+Math.random();
    setItems(prev => [...prev, { ...t, id }]);
    setTimeout(() => setItems(prev => prev.filter(i => i.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed top-4 right-4 space-y-2 z-50">
        {items.map(i => (
          <div key={i.id} className={`px-4 py-2 rounded-xl shadow text-white ${i.type==='success'?'bg-green-600':i.type==='error'?'bg-rose-600':'bg-slate-700'}`}>
            {i.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export function useToast(){ return useContext(ToastCtx); }