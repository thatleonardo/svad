import { StatusOferta } from '@svad/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { AlertTriangle, Ban, CheckCheck, Copy, Merge, Plus, Trash2, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LinkVoltar } from '../../components/Layout';
import { IconeModal, Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { Aviso, Botao, CabecalhoPagina, Campo, Cartao, Carregando, Entrada, Selecao } from '../../components/ui';
import { api, ErroApi } from '../../lib/api';
import { DIAS, DIAS_CURTOS, minutos, SLOTS } from '../../lib/formato';
import type { Aula, Docente, Janela, Oferta } from '../../lib/tipos';

interface Mudanca {
  docenteId?: string | null;
  diaSemana?: number | null;
  horaInicio?: string | null;
  horaFim?: string | null;
}

type Pendente =
  | { tipo: 'UNIFICACAO_NECESSARIA'; aulaId: string; dados: Mudanca; erro: ErroApi }
  | { tipo: 'FORA_DISPONIBILIDADE'; aulaId: string; dados: Mudanca; erro: ErroApi }
  | { tipo: 'CONFLITO_HOMOLOGADO'; aulaId: string; dados: Mudanca; erro: ErroApi };

/** Alocação de docentes na oferta, com autosave e validação em tempo real (artefato 04, seções 5.4–5.7). */
export default function OfertaPagina() {
  const { id } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const navegar = useNavigate();
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const [focoDocente, setFocoDocente] = useState<string | null>(null);

  const oferta = useQuery({ queryKey: ['oferta', id], queryFn: () => api<Oferta>(`/ofertas/${id}`) });
  const docentes = useQuery({
    queryKey: ['docentes', oferta.data?.curso.id],
    queryFn: () => api<Docente[]>(`/docentes?cursoId=${oferta.data!.curso.id}`),
    enabled: !!oferta.data,
  });
  useEffect(() => {
    if (!focoDocente) setFocoDocente(oferta.data?.aulas.find((a) => a.docente)?.docente?.id ?? null);
  }, [oferta.data, focoDocente]);

  const atualizar = (o: Oferta) => {
    qc.setQueryData(['oferta', id], o);
    void qc.invalidateQueries({ queryKey: ['ofertas'] });
    void qc.invalidateQueries({ queryKey: ['pendencias'] });
    void qc.invalidateQueries({ queryKey: ['conflitos'] });
  };

  const salvar = useMutation({
    mutationFn: ({ aulaId, dados, extra = {} }: { aulaId: string; dados: Mudanca; extra?: Record<string, unknown> }) =>
      api<{ oferta: Oferta; conflitoId: string | null }>(extra.confirmarUnificacao ? `/alocacoes/${aulaId}/unificacao` : `/alocacoes/${aulaId}`, {
        method: extra.confirmarUnificacao ? 'POST' : 'PATCH',
        corpo: { ...dados, ...extra },
      }),
    onSuccess: (r) => {
      atualizar(r.oferta);
      setPendente(null);
      if (r.conflitoId) {
        toast.mostrar({ tipo: 'alerta', titulo: 'Conflito de horário registrado', texto: 'Os coordenadores envolvidos foram avisados. Veja as sugestões da IA.' });
      }
    },
    onError: (e, v) => {
      const erro = e as ErroApi;
      if (['UNIFICACAO_NECESSARIA', 'FORA_DISPONIBILIDADE', 'CONFLITO_HOMOLOGADO'].includes(erro.codigo)) {
        setPendente({ tipo: erro.codigo as Pendente['tipo'], aulaId: v.aulaId, dados: v.dados, erro });
      } else {
        toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível salvar', texto: erro.message });
      }
      void qc.invalidateQueries({ queryKey: ['oferta', id] });
    },
  });

  const adicionar = useMutation({
    mutationFn: () => api<{ oferta: Oferta }>(`/ofertas/${id}/alocacoes`, { method: 'POST', corpo: {} }),
    onSuccess: (r) => atualizar(r.oferta),
  });
  const remover = useMutation({
    mutationFn: (aulaId: string) => api<Oferta>(`/alocacoes/${aulaId}`, { method: 'DELETE' }),
    onSuccess: (o) => atualizar(o),
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível remover', texto: (e as ErroApi).message }),
  });
  const homologar = useMutation({
    mutationFn: () => api(`/ofertas/${id}/homologacao`, { method: 'POST' }),
    onSuccess: () => {
      toast.mostrar({ tipo: 'sucesso', titulo: 'Oferta homologada', texto: 'Ela já aparece para a Secretaria.' });
      void qc.invalidateQueries({ queryKey: ['oferta', id] });
      void qc.invalidateQueries({ queryKey: ['ofertas'] });
      void qc.invalidateQueries({ queryKey: ['pendencias'] });
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Homologação bloqueada', texto: (e as ErroApi).message }),
  });

  if (oferta.isLoading || !oferta.data) return <Carregando />;
  const o = oferta.data;
  const travada = o.status === StatusOferta.HOMOLOGADO;

  return (
    <>
      <LinkVoltar para="/coordenacao">Grade do curso</LinkVoltar>
      <CabecalhoPagina
        titulo={`${o.disciplina.nome} · Turma ${o.turma}`}
        subtitulo={`${o.disciplina.codigo} · ${o.disciplina.cargaHoraria} h · ${o.aulas.length} aula(s) semanal(is) · ${o.curso.nome}`}
        acoes={
          <>
            <StatusBadge status={o.status} className="text-sm" />
            {!travada && (
              <Botao
                variante="sucesso"
                icone={<CheckCheck className="h-4 w-4" />}
                disabled={o.bloqueiosHomologacao.length > 0}
                title={o.bloqueiosHomologacao.join(' ') || 'Homologar oferta'}
                carregando={homologar.isPending}
                onClick={() => homologar.mutate()}
              >
                Homologar
              </Botao>
            )}
          </>
        }
      />

      {travada && (
        <Aviso tipo="sucesso" titulo="Oferta homologada e travada" className="mb-4">
          Alterações agora só por chamado e reabertura pela Gestão Acadêmica (RN-006).
        </Aviso>
      )}
      {!travada && o.bloqueiosHomologacao.length > 0 && (
        <Aviso tipo="info" titulo="Para homologar" className="mb-4">
          {o.bloqueiosHomologacao.join(' ')}
        </Aviso>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 space-y-4">
          {o.aulas.map((a, i) => (
            <CartaoAula
              key={`${a.id}-${o.versao}`}
              aula={a}
              numero={i + 1}
              docentes={docentes.data ?? []}
              travada={travada}
              salvando={salvar.isPending && salvar.variables?.aulaId === a.id}
              aoSalvar={(dados) => {
                if (dados.docenteId) setFocoDocente(dados.docenteId);
                salvar.mutate({ aulaId: a.id, dados });
              }}
              aoFocar={() => a.docente && setFocoDocente(a.docente.id)}
              aoRemover={o.aulas.length > 1 ? () => remover.mutate(a.id) : undefined}
            />
          ))}
          {!travada && (
            <div className="flex flex-wrap gap-2">
              <Botao icone={<Plus className="h-4 w-4" />} onClick={() => adicionar.mutate()} carregando={adicionar.isPending}>
                Adicionar aula semanal
              </Botao>
              <Link to={`/coordenacao/docentes?cursoId=${o.curso.id}`}>
                <Botao variante="fantasma" icone={<UserPlus className="h-4 w-4" />}>
                  Cadastrar ou vincular docente
                </Botao>
              </Link>
            </div>
          )}
        </div>
        <PainelDisponibilidade docenteId={focoDocente} docentes={docentes.data ?? []} />
      </div>

      {/* RN-003: unificação de turmas */}
      <Modal
        aberto={pendente?.tipo === 'UNIFICACAO_NECESSARIA'}
        aoFechar={() => setPendente(null)}
        icone={<IconeModal tom="marca"><Merge className="h-5 w-5" /></IconeModal>}
        titulo="As turmas estarão juntas nessa aula?"
        subtitulo="Mesmo docente, mesma disciplina e mesmo horário em outra turma do curso (RN-003)"
        rodape={
          <>
            <Botao onClick={() => setPendente(null)}>Não, escolher outro horário</Botao>
            <Botao variante="primario" carregando={salvar.isPending} onClick={() => pendente && salvar.mutate({ aulaId: pendente.aulaId, dados: pendente.dados, extra: { confirmarUnificacao: true } })}>
              Sim, unificar turmas
            </Botao>
          </>
        }
      >
        {pendente?.tipo === 'UNIFICACAO_NECESSARIA' && (
          <div className="space-y-3 text-sm">
            <p>
              Horário: <strong>{String(pendente.erro.detalhes.horario ?? '')}</strong>
            </p>
            <ul className="rounded-lg border border-slate-200">
              {(pendente.erro.detalhes.turmas as { turma: string; disciplina: string }[]).map((t) => (
                <li key={t.turma} className="border-b border-slate-100 px-3 py-2 last:border-0">
                  {t.disciplina} · Turma {t.turma}
                </li>
              ))}
              <li className="bg-marca-50/50 px-3 py-2 font-medium">
                {o.disciplina.nome} · Turma {o.turma} (esta)
              </li>
            </ul>
            <p className="text-xs text-slate-500">A unificação fica registrada com seu nome, data e hora.</p>
          </div>
        )}
      </Modal>

      {/* RN-015: fora da disponibilidade */}
      <Modal
        aberto={pendente?.tipo === 'FORA_DISPONIBILIDADE'}
        aoFechar={() => setPendente(null)}
        icone={<IconeModal tom="alerta"><AlertTriangle className="h-5 w-5" /></IconeModal>}
        titulo="Horário fora da disponibilidade"
        subtitulo="O docente não declarou esse horário como disponível (RN-015)"
        rodape={
          <>
            <Botao onClick={() => setPendente(null)}>Escolher outro horário</Botao>
            <Botao variante="alerta" carregando={salvar.isPending} onClick={() => pendente && salvar.mutate({ aulaId: pendente.aulaId, dados: pendente.dados, extra: { confirmarForaDisponibilidade: true } })}>
              Alocar mesmo assim
            </Botao>
          </>
        }
      >
        {pendente?.tipo === 'FORA_DISPONIBILIDADE' && (
          <div className="text-sm">
            <p className="mb-2 font-medium">Disponibilidade declarada:</p>
            <ul className="flex flex-wrap gap-1.5">
              {((pendente.erro.detalhes.disponibilidade as Janela[]) ?? []).map((j, i) => (
                <li key={i} className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">
                  {DIAS_CURTOS[j.diaSemana]} {j.inicio}–{j.fim}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>

      {/* RN-002: choque com oferta homologada */}
      <Modal
        aberto={pendente?.tipo === 'CONFLITO_HOMOLOGADO'}
        aoFechar={() => setPendente(null)}
        icone={<IconeModal tom="perigo"><Ban className="h-5 w-5" /></IconeModal>}
        titulo="Horário indisponível"
        subtitulo="O docente já está alocado nesse horário em uma oferta homologada (RN-002)"
        rodape={
          <>
            <Botao
              icone={<Copy className="h-4 w-4" />}
              onClick={() => {
                void navigator.clipboard?.writeText(`Solicitação de reabertura — ${pendente?.erro.message}`);
                toast.mostrar({ tipo: 'info', titulo: 'Dados copiados', texto: 'Cole na plataforma de chamados da instituição.' });
              }}
            >
              Copiar dados para o chamado
            </Botao>
            <Botao variante="primario" onClick={() => setPendente(null)}>
              Escolher outro horário
            </Botao>
          </>
        }
      >
        <p className="text-sm text-slate-700">{pendente?.erro.message}</p>
      </Modal>

      {/* atalho para o conflito da oferta */}
      {o.aulas.some((a) => a.conflitoId) && (
        <div className="mt-6">
          <Aviso tipo="alerta" titulo="Esta oferta tem conflito de horário">
            <button className="font-semibold underline" onClick={() => navegar(`/coordenacao/conflitos/${o.aulas.find((a) => a.conflitoId)!.conflitoId}`)}>
              Ver conflito e sugestões da IA
            </button>
          </Aviso>
        </div>
      )}
    </>
  );
}

function CartaoAula({
  aula,
  numero,
  docentes,
  travada,
  salvando,
  aoSalvar,
  aoFocar,
  aoRemover,
}: {
  aula: Aula;
  numero: number;
  docentes: Docente[];
  travada: boolean;
  salvando: boolean;
  aoSalvar: (d: Mudanca) => void;
  aoFocar: () => void;
  aoRemover?: () => void;
}) {
  const slotAtual = SLOTS.findIndex((s) => s.inicio === aula.horaInicio && s.fim === aula.horaFim);
  const [personalizado, setPersonalizado] = useState(slotAtual < 0 && !!aula.horaInicio);
  const [ini, setIni] = useState(aula.horaInicio ?? '');
  const [fim, setFim] = useState(aula.horaFim ?? '');
  const ativos = docentes.filter((d) => d.status === 'ATIVO' || d.id === aula.docente?.id);

  return (
    <Cartao
      className={clsx(aula.conflitoId && 'border-orange-300 ring-1 ring-orange-200')}
      titulo={
        <span className="flex items-center gap-2">
          Aula {numero}
          {aula.conflitoId && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700">em conflito</span>}
          {aula.unificacaoId && <span className="rounded-full bg-marca-50 px-2 py-0.5 text-xs font-semibold text-marca-700">turmas unificadas</span>}
          {aula.foraDisponibilidade && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">fora da disponibilidade</span>}
        </span>
      }
      acoes={
        <span className="flex items-center gap-2 text-xs text-slate-400">
          {salvando ? 'Salvando…' : 'Salvo'}
          {aoRemover && !travada && (
            <button onClick={aoRemover} className="rounded p-1 hover:bg-red-50 hover:text-red-600" aria-label={`Remover aula ${numero}`}>
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </span>
      }
    >
      <div className="grid gap-4 p-5 sm:grid-cols-2" onFocus={aoFocar}>
        <div className="sm:col-span-2">
          <Campo rotulo="Docente" id={`doc-${aula.id}`} dica="Somente docentes ativos vinculados ao curso.">
            <Selecao id={`doc-${aula.id}`} disabled={travada} value={aula.docente?.id ?? ''} onChange={(e) => aoSalvar({ docenteId: e.target.value || null })}>
              <option value="">Selecione…</option>
              {ativos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome} · {d.codigo}
                  {d.status === 'INATIVO' ? ' (inativo)' : ''}
                </option>
              ))}
            </Selecao>
          </Campo>
        </div>
        <Campo rotulo="Dia da semana" id={`dia-${aula.id}`}>
          <Selecao id={`dia-${aula.id}`} disabled={travada} value={aula.diaSemana ?? ''} onChange={(e) => aoSalvar({ diaSemana: e.target.value ? Number(e.target.value) : null })}>
            <option value="">Selecione…</option>
            {[1, 2, 3, 4, 5, 6].map((d) => (
              <option key={d} value={d}>
                {DIAS[d]}
              </option>
            ))}
          </Selecao>
        </Campo>
        <Campo rotulo="Horário" id={`hora-${aula.id}`}>
          <Selecao
            id={`hora-${aula.id}`}
            disabled={travada}
            value={personalizado ? 'outro' : slotAtual >= 0 ? String(slotAtual) : ''}
            onChange={(e) => {
              if (e.target.value === 'outro') return setPersonalizado(true);
              setPersonalizado(false);
              const s = SLOTS[Number(e.target.value)];
              aoSalvar(s ? { horaInicio: s.inicio, horaFim: s.fim } : { horaInicio: null, horaFim: null });
            }}
          >
            <option value="">Selecione…</option>
            {SLOTS.map((s, i) => (
              <option key={s.inicio} value={i}>
                {s.inicio}–{s.fim}
              </option>
            ))}
            <option value="outro">Outro horário…</option>
          </Selecao>
        </Campo>
        {personalizado && (
          <div className="grid grid-cols-2 gap-3 sm:col-span-2">
            <Campo rotulo="Início" id={`ini-${aula.id}`}>
              <Entrada id={`ini-${aula.id}`} type="time" value={ini} disabled={travada} onChange={(e) => setIni(e.target.value)} />
            </Campo>
            <Campo rotulo="Fim" id={`fim-${aula.id}`} erro={ini && fim && minutos(fim) <= minutos(ini) ? 'O fim deve ser depois do início.' : undefined}>
              <Entrada
                id={`fim-${aula.id}`}
                type="time"
                value={fim}
                disabled={travada}
                onChange={(e) => setFim(e.target.value)}
                onBlur={() => ini && fim && minutos(fim) > minutos(ini) && aoSalvar({ horaInicio: ini, horaFim: fim })}
              />
            </Campo>
          </div>
        )}
      </div>
    </Cartao>
  );
}

/** Disponibilidade do docente ao lado do formulário (reconhecer em vez de lembrar). */
function PainelDisponibilidade({ docenteId, docentes }: { docenteId: string | null; docentes: Docente[] }) {
  const disp = useQuery({
    queryKey: ['disponibilidade', docenteId],
    queryFn: () => api<{ janelas: Janela[]; ocupados: (Janela & { curso: string; disciplina: string })[] }>(`/docentes/${docenteId}/disponibilidade`),
    enabled: !!docenteId,
  });
  const nome = docentes.find((d) => d.id === docenteId)?.nome;
  const dias = [1, 2, 3, 4, 5, 6];
  const estado = (dia: number, s: (typeof SLOTS)[number]) => {
    const [i, f] = [minutos(s.inicio), minutos(s.fim)];
    const ocupado = disp.data?.ocupados.find((o) => o.diaSemana === dia && minutos(o.inicio) < f && minutos(o.fim) > i);
    if (ocupado) return { tipo: 'ocupado' as const, texto: ocupado.curso };
    const livre = disp.data?.janelas.some((j) => j.diaSemana === dia && minutos(j.inicio) <= i && minutos(j.fim) >= f);
    return { tipo: livre ? ('livre' as const) : ('indisponivel' as const), texto: livre ? 'livre' : '' };
  };
  return (
    <Cartao titulo={nome ? `Disponibilidade · ${nome}` : 'Disponibilidade do docente'} className="h-fit lg:sticky lg:top-20">
      {!docenteId ? (
        <p className="p-5 text-sm text-slate-500">Escolha um docente para ver a disponibilidade dele.</p>
      ) : disp.isLoading ? (
        <Carregando />
      ) : (
        <div className="p-4">
          <div className="grid grid-cols-[52px_repeat(6,1fr)] gap-1 text-[11px]">
            <span />
            {dias.map((d) => (
              <span key={d} className="text-center font-semibold text-slate-500">
                {DIAS_CURTOS[d]}
              </span>
            ))}
            {SLOTS.map((s) => (
              <div key={s.inicio} className="contents">
                <span className="flex items-center text-slate-500">{s.inicio}</span>
                {dias.map((d) => {
                  const e = estado(d, s);
                  return (
                    <span
                      key={d}
                      title={e.tipo === 'ocupado' ? `Já alocado(a) em ${e.texto}` : e.tipo === 'livre' ? 'Disponível' : 'Indisponível'}
                      className={clsx('flex h-8 items-center justify-center rounded-md border text-[10px] font-semibold', {
                        'border-emerald-200 bg-emerald-50 text-emerald-700': e.tipo === 'livre',
                        'border-marca-200 bg-marca-50 text-marca-700': e.tipo === 'ocupado',
                        'border-dashed border-slate-200 text-slate-300': e.tipo === 'indisponivel',
                      })}
                    >
                      {e.tipo === 'ocupado' ? e.texto : e.tipo === 'livre' ? '✓' : '—'}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border border-emerald-200 bg-emerald-50" /> livre</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border border-marca-200 bg-marca-50" /> já alocado (curso)</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border border-dashed border-slate-300" /> indisponível</span>
          </div>
        </div>
      )}
    </Cartao>
  );
}
