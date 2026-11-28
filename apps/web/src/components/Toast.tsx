import clsx from 'clsx';
import { AlertTriangle, Bell, CheckCircle2, X } from 'lucide-react';
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

interface Toast {
  id: number;
  titulo: string;
  texto?: string;
  tipo: 'info' | 'sucesso' | 'alerta' | 'erro';
}

const Ctx = createContext<{ mostrar: (t: Omit<Toast, 'id'>) => void }>(null!);
let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<Toast[]>([]);
  const remover = useCallback((id: number) => setItens((l) => l.filter((t) => t.id !== id)), []);
  const mostrar = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = ++seq;
      setItens((l) => [...l.slice(-3), { ...t, id }]);
      setTimeout(() => remover(id), 6000);
    },
    [remover],
  );
  const valor = useMemo(() => ({ mostrar }), [mostrar]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2" aria-live="polite">
        {itens.map((t) => {
          const Icone = t.tipo === 'sucesso' ? CheckCircle2 : t.tipo === 'info' ? Bell : AlertTriangle;
          return (
            <div key={t.id} className="pointer-events-auto flex gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg">
              <Icone
                className={clsx('mt-0.5 h-4 w-4 shrink-0', {
                  'text-emerald-600': t.tipo === 'sucesso',
                  'text-marca-600': t.tipo === 'info',
                  'text-orange-600': t.tipo === 'alerta',
                  'text-red-600': t.tipo === 'erro',
                })}
              />
              <div className="flex-1 text-sm">
                <p className="font-semibold text-slate-800">{t.titulo}</p>
                {t.texto && <p className="mt-0.5 text-slate-500">{t.texto}</p>}
              </div>
              <button onClick={() => remover(t.id)} className="text-slate-400 hover:text-slate-600" aria-label="Fechar aviso">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
