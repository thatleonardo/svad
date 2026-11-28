import clsx from 'clsx';
import { X } from 'lucide-react';
import { ReactNode, useEffect, useRef } from 'react';

/** Modal acessível: foco inicial, Esc para fechar, clique fora fecha. */
export function Modal({
  aberto,
  aoFechar,
  titulo,
  subtitulo,
  icone,
  children,
  rodape,
  largura = 'md',
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  icone?: ReactNode;
  children: ReactNode;
  rodape?: ReactNode;
  largura?: 'md' | 'lg';
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    document.addEventListener('keydown', tecla);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', tecla);
  }, [aberto, aoFechar]);
  if (!aberto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]" onMouseDown={aoFechar}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
        className={clsx('max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-2xl outline-none', largura === 'lg' ? 'max-w-3xl' : 'max-w-lg')}
      >
        <header className="flex items-start gap-3 border-b border-slate-100 px-6 py-4">
          {icone}
          <div className="flex-1">
            <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
            {subtitulo && <p className="mt-0.5 text-sm text-slate-500">{subtitulo}</p>}
          </div>
          <button onClick={aoFechar} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="px-6 py-5">{children}</div>
        {rodape && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">{rodape}</footer>}
      </div>
    </div>
  );
}

export function IconeModal({ children, tom }: { children: ReactNode; tom: 'marca' | 'alerta' | 'perigo' | 'ia' }) {
  const t = { marca: 'bg-marca-50 text-marca-700', alerta: 'bg-orange-50 text-orange-600', perigo: 'bg-red-50 text-red-600', ia: 'bg-ia-50 text-ia-600' }[tom];
  return <div className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', t)}>{children}</div>;
}
