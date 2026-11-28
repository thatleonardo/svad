import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import { ButtonHTMLAttributes, forwardRef, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

type Variante = 'primario' | 'secundario' | 'sucesso' | 'perigo' | 'alerta' | 'fantasma' | 'ia';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-marca-700 text-white hover:bg-marca-800 border-marca-700',
  secundario: 'bg-white text-slate-700 hover:bg-slate-50 border-slate-300',
  sucesso: 'bg-emerald-700 text-white hover:bg-emerald-800 border-emerald-700',
  perigo: 'bg-red-600 text-white hover:bg-red-700 border-red-600',
  alerta: 'bg-orange-600 text-white hover:bg-orange-700 border-orange-600',
  fantasma: 'bg-transparent text-slate-600 hover:bg-slate-100 border-transparent',
  ia: 'bg-ia-600 text-white hover:bg-ia-700 border-ia-600',
};

export const Botao = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; tamanho?: 'sm' | 'md'; carregando?: boolean; icone?: ReactNode }
>(function Botao({ variante = 'secundario', tamanho = 'md', carregando, icone, className, children, disabled, ...p }, ref) {
  return (
    <button
      ref={ref}
      disabled={disabled || carregando}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg border font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca-500 disabled:cursor-not-allowed disabled:opacity-50',
        tamanho === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
        VARIANTES[variante],
        className,
      )}
      {...p}
    >
      {carregando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icone}
      {children}
    </button>
  );
});

export function Cartao({ className, children, titulo, acoes }: { className?: string; children: ReactNode; titulo?: ReactNode; acoes?: ReactNode }) {
  return (
    <section className={clsx('min-w-0 rounded-xl border border-slate-200 bg-white shadow-cartao', className)}>
      {(titulo || acoes) && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-800">{titulo}</h2>
          {acoes}
        </header>
      )}
      {children}
    </section>
  );
}

export function CabecalhoPagina({ titulo, subtitulo, acoes }: { titulo: ReactNode; subtitulo?: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </div>
  );
}

export function Campo({ rotulo, dica, erro, children, id }: { rotulo: string; dica?: ReactNode; erro?: string; children: ReactNode; id?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {rotulo}
      </label>
      {children}
      {erro ? <p className="text-xs text-red-600">{erro}</p> : dica ? <p className="text-xs text-slate-500">{dica}</p> : null}
    </div>
  );
}

const base =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-marca-500 focus:outline-none focus:ring-2 focus:ring-marca-100 disabled:bg-slate-50 disabled:text-slate-500';

export const Entrada = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Entrada({ className, ...p }, ref) {
  return <input ref={ref} className={clsx(base, className)} {...p} />;
});

export function Selecao({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={clsx(base, 'pr-8', className)} {...p} />;
}

export function AreaTexto({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx(base, 'min-h-[88px]', className)} {...p} />;
}

const AVISOS = {
  info: { cls: 'border-marca-200 bg-marca-50 text-marca-900', Icone: Info },
  alerta: { cls: 'border-orange-200 bg-orange-50 text-orange-900', Icone: AlertTriangle },
  sucesso: { cls: 'border-emerald-200 bg-emerald-50 text-emerald-900', Icone: CheckCircle2 },
  erro: { cls: 'border-red-200 bg-red-50 text-red-900', Icone: XCircle },
};

export function Aviso({ tipo = 'info', titulo, children, className }: { tipo?: keyof typeof AVISOS; titulo?: ReactNode; children?: ReactNode; className?: string }) {
  const { cls, Icone } = AVISOS[tipo];
  return (
    <div role={tipo === 'erro' ? 'alert' : 'status'} className={clsx('flex gap-3 rounded-lg border px-4 py-3 text-sm', cls, className)}>
      <Icone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="space-y-0.5">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className="opacity-90">{children}</div>}
      </div>
    </div>
  );
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {texto}
    </div>
  );
}

export function Vazio({ titulo, texto, icone }: { titulo: string; texto?: string; icone?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      {icone && <div className="text-slate-300">{icone}</div>}
      <p className="font-medium text-slate-700">{titulo}</p>
      {texto && <p className="max-w-sm text-sm text-slate-500">{texto}</p>}
    </div>
  );
}

export function Tabela({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className={clsx('w-full text-left text-sm', className)}>{children}</table>
    </div>
  );
}

export const th = 'whitespace-nowrap border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500';
export const td = 'border-b border-slate-100 px-4 py-3 align-middle';

export function Indicador({ valor, rotulo, destaque, icone }: { valor: ReactNode; rotulo: ReactNode; destaque?: string; icone?: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-cartao">
      <div className="flex items-center justify-between">
        <p className={clsx('text-2xl font-bold', destaque ?? 'text-slate-900')}>{valor}</p>
        {icone && <span className="text-slate-300">{icone}</span>}
      </div>
      <div className="mt-1 text-sm text-slate-500">{rotulo}</div>
    </div>
  );
}
