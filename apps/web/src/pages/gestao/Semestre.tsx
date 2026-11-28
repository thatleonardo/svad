import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, ClipboardCheck, FileUp, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useToast } from '../../components/Toast';
import { Botao, CabecalhoPagina, Campo, Cartao, Carregando, Entrada } from '../../components/ui';
import { api, ErroApi } from '../../lib/api';
import { dataBr } from '../../lib/formato';
import type { Semestre } from '../../lib/tipos';

const dia = (iso: string) => iso.slice(0, 10);

/** RF-016: semestre e prazos (artefato 04, seção 5.16). */
export default function SemestrePagina() {
  const qc = useQueryClient();
  const toast = useToast();
  const s = useQuery({ queryKey: ['semestre'], queryFn: () => api<Semestre>('/semestres/ativo') });
  const [form, setForm] = useState({ dataInicio: '', dataFim: '', prazoDisponibilidade: '', prazoAlocacao: '' });
  useEffect(() => {
    if (s.data)
      setForm({ dataInicio: dia(s.data.dataInicio), dataFim: dia(s.data.dataFim), prazoDisponibilidade: dia(s.data.prazoDisponibilidade), prazoAlocacao: dia(s.data.prazoAlocacao) });
  }, [s.data]);
  const salvar = useMutation({
    mutationFn: () => api(`/semestres/${s.data!.id}`, { method: 'PATCH', corpo: form }),
    onSuccess: () => {
      toast.mostrar({ tipo: 'sucesso', titulo: 'Prazos atualizados', texto: 'Já valem para professores e coordenadores.' });
      void qc.invalidateQueries({ queryKey: ['semestre'] });
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível salvar', texto: (e as ErroApi).message }),
  });
  if (s.isLoading || !s.data) return <Carregando />;
  const campo = (k: keyof typeof form, rotulo: string) => (
    <Campo rotulo={rotulo} id={k}>
      <Entrada id={k} type="date" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
    </Campo>
  );
  const etapas = [
    { Icone: FileUp, titulo: 'Importação do sistema principal', texto: 'Ofertas criadas como Não Iniciado' },
    { Icone: UserCheck, titulo: 'Professores declaram disponibilidade', texto: `até ${dataBr(form.prazoDisponibilidade)}` },
    { Icone: CalendarCheck, titulo: 'Coordenadores alocam e homologam', texto: `até ${dataBr(form.prazoAlocacao)}` },
    { Icone: ClipboardCheck, titulo: 'Secretaria registra no sistema oficial', texto: 'a partir das homologações' },
  ];
  return (
    <>
      <CabecalhoPagina titulo={`Semestre ${s.data.codigo}`} subtitulo="Os prazos valem para todos os cursos." />
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Cartao titulo="Datas e prazos">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {campo('dataInicio', 'Início das aulas')}
            {campo('dataFim', 'Fim das aulas')}
            {campo('prazoDisponibilidade', 'Prazo de disponibilidade (professores)')}
            {campo('prazoAlocacao', 'Prazo de alocação (coordenadores)')}
            <div className="flex justify-end sm:col-span-2">
              <Botao variante="primario" carregando={salvar.isPending} onClick={() => salvar.mutate()}>
                Salvar prazos
              </Botao>
            </div>
          </div>
        </Cartao>
        <Cartao titulo="Linha do tempo">
          <ol className="space-y-4 p-5">
            {etapas.map(({ Icone, titulo, texto }, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marca-50 text-marca-700">
                  <Icone className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-800">{titulo}</p>
                  <p className="text-xs text-slate-500">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </Cartao>
      </div>
    </>
  );
}
