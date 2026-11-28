import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileClock,
  FileUp,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  ListTodo,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { dataBr, dataHoraBr, iniciais } from '../lib/formato';
import { useTempoReal } from '../lib/tempo-real';
import type { Notificacao, Semestre } from '../lib/tipos';

type ItemMenu = [string, string, typeof LayoutGrid];

const MENUS: Record<string, { titulo: string; itens: ItemMenu[] }> = {
  COORDENADOR: {
    titulo: 'Coordenação',
    itens: [
      ['/coordenacao', 'Grade do curso', LayoutGrid],
      ['/coordenacao/conflitos', 'Conflitos', AlertTriangle],
      ['/coordenacao/docentes', 'Docentes', Users],
      ['/coordenacao/solicitacoes', 'Solicitações', Inbox],
    ],
  },
  PROFESSOR: {
    titulo: 'Professor',
    itens: [
      ['/professor', 'Disponibilidade', CalendarClock],
      ['/professor/agenda', 'Minha agenda', CalendarDays],
    ],
  },
  SECRETARIA: {
    titulo: 'Secretaria Acadêmica',
    itens: [
      ['/secretaria', 'Ofertas homologadas', ClipboardCheck],
      ['/secretaria/docentes', 'Docentes', Users],
    ],
  },
  GESTAO: {
    titulo: 'Gestão Acadêmica',
    itens: [
      ['/gestao', 'Dashboard', LayoutDashboard],
      ['/gestao/semestre', 'Semestre e prazos', CalendarClock],
      ['/gestao/auditoria', 'Auditoria', FileClock],
      ['/gestao/importacao', 'Importação', FileUp],
    ],
  },
};

const PAPEIS: Record<string, string> = { COORDENADOR: 'Coordenação', PROFESSOR: 'Professor(a)', SECRETARIA: 'Secretaria', GESTAO: 'Gestão Acadêmica' };

export function Layout() {
  const { usuario, sair } = useAuth();
  const [menuAberto, setMenuAberto] = useState(false);
  const local = useLocation();
  useTempoReal(!!usuario);
  useEffect(() => setMenuAberto(false), [local.pathname]);
  const semestre = useQuery({ queryKey: ['semestre'], queryFn: () => api<Semestre>('/semestres/ativo') });
  if (!usuario) return null;
  const menu = MENUS[usuario.papel];

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[248px_1fr]">
      {/* menu lateral */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-marca-800 text-marca-100 transition-transform lg:static lg:translate-x-0',
          menuAberto ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-sm font-bold text-marca-800">SV</div>
          <div>
            <p className="font-bold text-white">SVAD</p>
            <p className="text-xs text-marca-200">Alocação docente</p>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setMenuAberto(false)} aria-label="Fechar menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="px-5 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-marca-200/70">{menu.titulo}</p>
        <nav className="flex flex-col gap-1 px-3">
          {menu.itens.map(([para, texto, Icone]) => (
            <NavLink
              key={para}
              to={para}
              end={para.split('/').length === 2}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-white text-marca-800' : 'text-marca-100 hover:bg-white/10',
                )
              }
            >
              <Icone className="h-4 w-4" aria-hidden />
              {texto}
            </NavLink>
          ))}
        </nav>
        {semestre.data && (
          <div className="mt-auto border-t border-white/10 px-5 py-4 text-xs text-marca-200">
            <p>
              Semestre ativo: <span className="font-semibold text-white">{semestre.data.codigo}</span>
            </p>
            <p className="mt-0.5">Prazo de alocação: {dataBr(semestre.data.prazoAlocacao)}</p>
          </div>
        )}
      </aside>
      {menuAberto && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setMenuAberto(false)} />}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMenuAberto(true)} aria-label="Abrir menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {semestre.data && (
              <span className="hidden rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 sm:inline">
                Semestre {semestre.data.codigo}
              </span>
            )}
            {usuario.papel === 'COORDENADOR' && <CentralPendencias />}
            <SinoNotificacoes />
            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700">
                {iniciais(usuario.nome)}
              </div>
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold text-slate-800">{usuario.nome}</p>
                <p className="text-xs text-slate-500">
                  {PAPEIS[usuario.papel]}
                  {usuario.cursos.length ? ` · ${usuario.cursos.map((c) => c.codigo).join(', ')}` : ''}
                  {usuario.docente ? ` · ${usuario.docente.codigo}` : ''}
                </p>
              </div>
              <button onClick={() => void sair()} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100" title="Sair" aria-label="Sair">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Popover({ botao, children, aberto, setAberto }: { botao: ReactNode; children: ReactNode; aberto: boolean; setAberto: (v: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fora = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setAberto(false);
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [setAberto]);
  return (
    <div className="relative" ref={ref}>
      {botao}
      {aberto && (
        <div className="absolute right-0 top-12 z-30 w-[min(92vw,380px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">{children}</div>
      )}
    </div>
  );
}

interface Pendencias {
  total: number;
  itens: { tipo: 'CONFLITO' | 'RASCUNHO' | 'NAO_INICIADO' | 'PRONTA' | 'SOLICITACAO'; titulo: string; detalhe: string; link: string }[];
}

const COR_PENDENCIA = { CONFLITO: 'bg-orange-500', RASCUNHO: 'bg-amber-400', NAO_INICIADO: 'bg-slate-400', PRONTA: 'bg-emerald-500', SOLICITACAO: 'bg-marca-500' };

/** RF-004 / US-03: central flutuante de pendências, presente em todas as telas do coordenador. */
function CentralPendencias() {
  const [aberto, setAberto] = useState(false);
  const navegar = useNavigate();
  const { data } = useQuery({ queryKey: ['pendencias'], queryFn: () => api<Pendencias>('/pendencias'), refetchInterval: 60_000 });
  return (
    <Popover
      aberto={aberto}
      setAberto={setAberto}
      botao={
        <button
          onClick={() => setAberto(!aberto)}
          onMouseEnter={() => setAberto(true)}
          className="relative flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          aria-label="Pendências"
        >
          <ListTodo className="h-4 w-4" />
          <span className="hidden sm:inline">Pendências</span>
          {!!data?.total && <span className="rounded-full bg-orange-500 px-1.5 text-xs font-bold text-white">{data.total}</span>}
        </button>
      }
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold">Pendências</p>
        <span className="text-xs text-slate-500">{data?.total ?? 0} em aberto</span>
      </div>
      <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
        {!data?.itens.length && <li className="px-4 py-8 text-center text-sm text-slate-500">Nenhuma pendência. Tudo em dia!</li>}
        {data?.itens.map((i, n) => (
          <li key={n}>
            <button
              onClick={() => {
                setAberto(false);
                navegar(i.link);
              }}
              className="flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50"
            >
              <span className={clsx('mt-1.5 h-2 w-2 shrink-0 rounded-full', COR_PENDENCIA[i.tipo])} />
              <span className="text-sm">
                <span className="font-medium text-slate-800">{i.titulo}</span>
                <span className="block text-xs text-slate-500">{i.detalhe}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Popover>
  );
}

function SinoNotificacoes() {
  const [aberto, setAberto] = useState(false);
  const qc = useQueryClient();
  const navegar = useNavigate();
  const { data = [] } = useQuery({ queryKey: ['notificacoes'], queryFn: () => api<Notificacao[]>('/notificacoes') });
  const naoLidas = data.filter((n) => !n.lidaEm).length;
  const marcarTodas = useMutation({
    mutationFn: () => api('/notificacoes/lidas', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notificacoes'] }),
  });
  const abrir = async (n: Notificacao) => {
    if (!n.lidaEm) await api(`/notificacoes/${n.id}/lida`, { method: 'PATCH' }).catch(() => undefined);
    void qc.invalidateQueries({ queryKey: ['notificacoes'] });
    setAberto(false);
    if (n.link) navegar(n.link);
  };
  return (
    <Popover
      aberto={aberto}
      setAberto={setAberto}
      botao={
        <button onClick={() => setAberto(!aberto)} className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-50" aria-label={`Notificações (${naoLidas} não lidas)`}>
          <Bell className="h-4 w-4 text-slate-600" />
          {naoLidas > 0 && (
            <span className="absolute -right-1 -top-1 rounded-full border-2 border-white bg-orange-500 px-1.5 text-[10px] font-bold text-white">{naoLidas}</span>
          )}
        </button>
      }
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold">Notificações</p>
        {naoLidas > 0 && (
          <button onClick={() => marcarTodas.mutate()} className="text-xs font-medium text-marca-600 hover:underline">
            Marcar todas como lidas
          </button>
        )}
      </div>
      <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
        {!data.length && (
          <li className="flex flex-col items-center gap-2 px-4 py-8 text-sm text-slate-500">
            <ClipboardList className="h-6 w-6 text-slate-300" /> Sem notificações.
          </li>
        )}
        {data.map((n) => (
          <li key={n.id}>
            <button onClick={() => void abrir(n)} className={clsx('w-full px-4 py-3 text-left hover:bg-slate-50', !n.lidaEm && 'bg-marca-50/40')}>
              <p className="flex items-center gap-2 text-sm font-medium text-slate-800">
                {!n.lidaEm && <span className="h-1.5 w-1.5 rounded-full bg-marca-500" />}
                {n.titulo}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{n.mensagem}</p>
              <p className="mt-1 text-[11px] text-slate-400">{dataHoraBr(n.criadaEm)}</p>
            </button>
          </li>
        ))}
      </ul>
    </Popover>
  );
}

export function LinkVoltar({ para, children }: { para: string; children: ReactNode }) {
  return (
    <Link to={para} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-marca-600 hover:underline">
      ← {children}
    </Link>
  );
}

