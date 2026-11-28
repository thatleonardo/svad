import { StatusOferta } from '@svad/shared';

/** RNF-002: status sempre com cor + ícone + texto (nunca só cor). */
const CONFIG: Record<StatusOferta, { icone: string; texto: string; classe: string }> = {
  [StatusOferta.NAO_INICIADO]: { icone: '○', texto: 'Não Iniciado', classe: 'bg-slate-100 text-slate-700' },
  [StatusOferta.RASCUNHO]: { icone: '✎', texto: 'Rascunho', classe: 'bg-amber-100 text-amber-800' },
  [StatusOferta.EM_CONFLITO]: { icone: '⚠', texto: 'Em Conflito', classe: 'bg-orange-100 text-orange-800' },
  [StatusOferta.HOMOLOGADO]: { icone: '✓', texto: 'Homologado', classe: 'bg-green-100 text-green-800' },
};

export function StatusBadge({ status }: { status: StatusOferta }) {
  const c = CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.classe}`}>
      <span aria-hidden="true">{c.icone}</span>
      {c.texto}
    </span>
  );
}
