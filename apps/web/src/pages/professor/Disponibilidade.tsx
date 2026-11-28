import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { CalendarClock, Check, Lock, Plus, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { IconeModal, Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { AreaTexto, Aviso, Botao, CabecalhoPagina, Campo, Cartao, Carregando } from '../../components/ui';
import { api, ErroApi } from '../../lib/api';
import { dataBr, DIAS, minutos, SLOTS } from '../../lib/formato';
import type { Janela } from '../../lib/tipos';

interface MinhaDisp {
  prazo: string;
  prazoAberto: boolean;
  janelas: Janela[];
  ocupados: (Janela & { curso: string; disciplina: string })[];
}

const DIAS_GRADE = [1, 2, 3, 4, 5, 6];
const chave = (dia: number, i: number) => `${dia}-${i}`;

/** RF-008 / US-08: matriz de disponibilidade com salvamento automático (artefato 04, seção 5.10). */
export default function Disponibilidade() {
  const qc = useQueryClient();
  const toast = useToast();
  const disp = useQuery({ queryKey: ['minha-disponibilidade'], queryFn: () => api<MinhaDisp>('/me/disponibilidade') });
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [solicitar, setSolicitar] = useState(false);

  const original = useMemo(() => {
    const s = new Set<string>();
    disp.data?.janelas.forEach((j) =>
      SLOTS.forEach((slot, i) => {
        if (j.diaSemana && minutos(j.inicio) <= minutos(slot.inicio) && minutos(j.fim) >= minutos(slot.fim)) s.add(chave(j.diaSemana, i));
      }),
    );
    return s;
  }, [disp.data]);
  useEffect(() => setMarcados(new Set(original)), [original]);

  const salvar = useMutation({
    mutationFn: (s: Set<string>) =>
      api<MinhaDisp>('/me/disponibilidade', {
        method: 'PUT',
        corpo: { janelas: [...s].map((k) => { const [d, i] = k.split('-').map(Number); return { diaSemana: d, ...SLOTS[i] }; }) },
      }),
    onSuccess: (d) => qc.setQueryData(['minha-disponibilidade'], d),
    onError: (e) => {
      toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível salvar', texto: (e as ErroApi).message });
      setMarcados(new Set(original));
    },
  });

  if (disp.isLoading || !disp.data) return <Carregando />;
  const d = disp.data;
  const ocupado = (dia: number, i: number) => d.ocupados.find((o) => o.diaSemana === dia && minutos(o.inicio) < minutos(SLOTS[i].fim) && minutos(o.fim) > minutos(SLOTS[i].inicio));

  const alternar = (dia: number, i: number) => {
    if (!d.prazoAberto) return setSolicitar(true);
    const n = new Set(marcados);
    if (n.has(chave(dia, i))) n.delete(chave(dia, i));
    else n.add(chave(dia, i));
    setMarcados(n);
    salvar.mutate(n);
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Minha disponibilidade"
        subtitulo={d.prazoAberto ? 'Clique nos horários para marcar ou desmarcar. As alterações são salvas automaticamente.' : 'O prazo terminou: alterações agora dependem de aprovação da coordenação.'}
        acoes={
          <span
            className={clsx(
              'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium',
              d.prazoAberto ? 'border-marca-200 bg-marca-50 text-marca-800' : 'border-amber-200 bg-amber-50 text-amber-800',
            )}
          >
            {d.prazoAberto ? <CalendarClock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            Prazo para alterações: {dataBr(d.prazo)}
          </span>
        }
      />
      <Cartao
        acoes={<span className="text-xs text-slate-500">{salvar.isPending ? 'Salvando…' : `${marcados.size} horários disponíveis · ${d.ocupados.length} já alocados`}</span>}
        titulo="Semana"
      >
        <div className="overflow-x-auto p-5">
          <div className="grid min-w-[680px] grid-cols-[110px_repeat(6,1fr)] gap-2">
            <span />
            {DIAS_GRADE.map((dia) => (
              <span key={dia} className="text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                {DIAS[dia]}
              </span>
            ))}
            {SLOTS.map((s, i) => (
              <div key={s.inicio} className="contents">
                <span className="flex items-center text-xs font-medium text-slate-500">
                  {s.inicio}–{s.fim}
                </span>
                {DIAS_GRADE.map((dia) => {
                  const oc = ocupado(dia, i);
                  const on = marcados.has(chave(dia, i));
                  return (
                    <button
                      key={dia}
                      onClick={() => !oc && alternar(dia, i)}
                      disabled={!!oc}
                      aria-pressed={on}
                      aria-label={`${DIAS[dia]} ${s.inicio}: ${oc ? `alocado em ${oc.curso}` : on ? 'disponível' : 'indisponível'}`}
                      className={clsx(
                        'flex h-11 items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition',
                        oc
                          ? 'cursor-default border-marca-200 bg-marca-50 text-marca-700'
                          : on
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-dashed border-slate-300 text-slate-400 hover:border-slate-400 hover:bg-slate-50',
                      )}
                      title={oc ? `${oc.disciplina} (${oc.curso})` : undefined}
                    >
                      {oc ? oc.curso : on ? <><Check className="h-3.5 w-3.5" /> disponível</> : <Plus className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-emerald-300 bg-emerald-50" /> disponível</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-marca-200 bg-marca-50" /> já alocado por um curso</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-dashed border-slate-300" /> indisponível</span>
          </div>
        </div>
      </Cartao>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-cartao">
        <div>
          <p className="font-semibold text-slate-800">Precisa mudar depois do prazo?</p>
          <p className="text-sm text-slate-500">A alteração vira uma solicitação com justificativa para a coordenação aprovar.</p>
        </div>
        <Botao icone={<Send className="h-4 w-4" />} onClick={() => setSolicitar(true)}>
          Solicitar alteração
        </Botao>
      </div>
      <ModalSolicitacao aberto={solicitar} aoFechar={() => setSolicitar(false)} />
    </>
  );
}

function ModalSolicitacao({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const toast = useToast();
  const [justificativa, setJustificativa] = useState('');
  const [incluir, setIncluir] = useState<Janela[]>([]);
  const [remover, setRemover] = useState<Janela[]>([]);
  const [dia, setDia] = useState(1);
  const [slot, setSlot] = useState(4);
  const enviar = useMutation({
    mutationFn: () => api('/me/solicitacoes', { method: 'POST', corpo: { justificativa, incluir, remover } }),
    onSuccess: () => {
      toast.mostrar({ tipo: 'sucesso', titulo: 'Solicitação enviada', texto: 'A coordenação foi notificada.' });
      setJustificativa('');
      setIncluir([]);
      setRemover([]);
      aoFechar();
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível enviar', texto: (e as ErroApi).message }),
  });
  const janela = (): Janela => ({ diaSemana: dia, ...SLOTS[slot] });
  const lista = (l: Janela[], cor: string, sinal: string) =>
    l.map((j, i) => (
      <span key={i} className={clsx('rounded-md px-2 py-1 text-xs font-medium', cor)}>
        {sinal} {DIAS[j.diaSemana]} {j.inicio}–{j.fim}
      </span>
    ));
  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      icone={<IconeModal tom="marca"><Send className="h-5 w-5" /></IconeModal>}
      titulo="Solicitar alteração de disponibilidade"
      subtitulo="Fora do prazo, a mudança depende de aprovação da coordenação (RN-005)"
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" disabled={justificativa.trim().length < 10 || (!incluir.length && !remover.length)} carregando={enviar.isPending} onClick={() => enviar.mutate()}>
            Enviar solicitação
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-2">
          <Campo rotulo="Dia" id="sol-dia">
            <select id="sol-dia" className="rounded-lg border border-slate-300 px-2 py-2 text-sm" value={dia} onChange={(e) => setDia(Number(e.target.value))}>
              {DIAS_GRADE.map((d) => <option key={d} value={d}>{DIAS[d]}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Horário" id="sol-slot">
            <select id="sol-slot" className="rounded-lg border border-slate-300 px-2 py-2 text-sm" value={slot} onChange={(e) => setSlot(Number(e.target.value))}>
              {SLOTS.map((s, i) => <option key={i} value={i}>{s.inicio}–{s.fim}</option>)}
            </select>
          </Campo>
          <Botao tamanho="sm" onClick={() => setIncluir([...incluir, janela()])}>+ Incluir</Botao>
          <Botao tamanho="sm" onClick={() => setRemover([...remover, janela()])}>− Remover</Botao>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {lista(incluir, 'bg-emerald-50 text-emerald-800', '+')}
          {lista(remover, 'bg-red-50 text-red-700', '−')}
          {!incluir.length && !remover.length && <p className="text-xs text-slate-500">Adicione os horários a incluir ou remover.</p>}
        </div>
        <Campo rotulo="Justificativa" id="sol-just" dica="Mínimo de 10 caracteres.">
          <AreaTexto id="sol-just" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} placeholder="Ex.: mudança de horário em outro vínculo a partir de fevereiro." />
        </Campo>
        <Aviso tipo="info">Você acompanha a resposta pelas notificações.</Aviso>
      </div>
    </Modal>
  );
}
