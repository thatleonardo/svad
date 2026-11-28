import { StatusOferta } from '@svad/shared';
import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, Circle, PencilLine } from 'lucide-react';

/** RNF-002: status sempre com cor + ícone + texto (nunca só cor). */
export const STATUS: Record<StatusOferta, { texto: string; classe: string; Icone: typeof Circle; barra: string }> = {
  [StatusOferta.NAO_INICIADO]: { texto: 'Não Iniciado', classe: 'bg-slate-100 text-slate-700 ring-slate-200', Icone: Circle, barra: 'bg-slate-300' },
  [StatusOferta.RASCUNHO]: { texto: 'Rascunho', classe: 'bg-amber-50 text-amber-800 ring-amber-200', Icone: PencilLine, barra: 'bg-amber-400' },
  [StatusOferta.EM_CONFLITO]: { texto: 'Em Conflito', classe: 'bg-orange-50 text-orange-800 ring-orange-200', Icone: AlertTriangle, barra: 'bg-orange-500' },
  [StatusOferta.HOMOLOGADO]: { texto: 'Homologado', classe: 'bg-emerald-50 text-emerald-800 ring-emerald-200', Icone: CheckCircle2, barra: 'bg-emerald-600' },
};

export function StatusBadge({ status, className }: { status: StatusOferta; className?: string }) {
  const s = STATUS[status];
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', s.classe, className)}>
      <s.Icone className="h-3.5 w-3.5" aria-hidden />
      {s.texto}
    </span>
  );
}
