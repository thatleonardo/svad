import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Info, Link2, Search, UserPlus } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Aviso, Botao, CabecalhoPagina, Campo, Cartao, Carregando, Entrada, Tabela, td, th, Vazio } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { api, ErroApi } from '../../lib/api';
import { iniciais } from '../../lib/formato';
import { useCursoAtual } from '../../lib/hooks';
import type { Docente } from '../../lib/tipos';

const mascara = (v: string) =>
  v
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');

/** US-01: cadastro e vínculo de docente por CPF (artefato 04, seção 5.8). */
export default function Docentes() {
  const { cursoId, curso } = useCursoAtual();
  const qc = useQueryClient();
  const toast = useToast();
  const [cpf, setCpf] = useState('');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [existente, setExistente] = useState<Docente | null>(null);
  const [buscou, setBuscou] = useState(false);
  const [erroCpf, setErroCpf] = useState('');

  const docentes = useQuery({ queryKey: ['docentes', cursoId], queryFn: () => api<Docente[]>(`/docentes?cursoId=${cursoId}`), enabled: !!cursoId });

  const buscar = useMutation({
    mutationFn: () => api<{ encontrado: boolean; docente: Docente | null }>(`/docentes/cpf/${cpf.replace(/\D/g, '')}`),
    onSuccess: (r) => {
      setErroCpf('');
      setBuscou(true);
      setExistente(r.docente);
    },
    onError: (e) => setErroCpf((e as ErroApi).message),
  });

  const limpar = () => {
    setCpf('');
    setNome('');
    setEmail('');
    setExistente(null);
    setBuscou(false);
  };
  const atualizar = () => void qc.invalidateQueries({ queryKey: ['docentes'] });

  const cadastrar = useMutation({
    mutationFn: () => api<Docente>('/docentes', { method: 'POST', corpo: { nome, cpf, email, cursoId } }),
    onSuccess: (d) => {
      toast.mostrar({ tipo: 'sucesso', titulo: 'Docente cadastrado', texto: `${d.nome} recebeu a matrícula ${d.codigo}.` });
      limpar();
      atualizar();
    },
    onError: (e) => {
      const err = e as ErroApi;
      if (err.codigo === 'CPF_JA_CADASTRADO') setExistente(err.detalhes.docente as Docente);
      else toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível cadastrar', texto: err.message });
    },
  });
  const vincular = useMutation({
    mutationFn: (id: string) => api<Docente>(`/docentes/${id}/vinculos`, { method: 'POST', corpo: { cursoId } }),
    onSuccess: (d) => {
      toast.mostrar({ tipo: 'sucesso', titulo: 'Docente vinculado', texto: `${d.nome} agora pode ser alocado em ${curso?.nome}.` });
      limpar();
      atualizar();
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível vincular', texto: (e as ErroApi).message }),
  });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!buscou) buscar.mutate();
    else if (!existente) cadastrar.mutate();
  };
  const jaVinculado = existente?.cursos.some((c) => c.id === cursoId);

  return (
    <>
      <CabecalhoPagina titulo="Docentes" subtitulo={`Comece pelo CPF: se o docente já existir, basta vinculá-lo a ${curso?.nome ?? 'seu curso'}.`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Cartao titulo="Cadastrar ou vincular">
          <form onSubmit={enviar} className="space-y-4 p-5">
            <Campo rotulo="CPF" id="cpf" erro={erroCpf}>
              <div className="flex gap-2">
                <Entrada
                  id="cpf"
                  inputMode="numeric"
                  value={cpf}
                  onChange={(e) => {
                    setCpf(mascara(e.target.value));
                    setBuscou(false);
                    setExistente(null);
                  }}
                  placeholder="000.000.000-00"
                />
                <Botao type="button" icone={<Search className="h-4 w-4" />} disabled={cpf.replace(/\D/g, '').length !== 11} carregando={buscar.isPending} onClick={() => buscar.mutate()}>
                  Buscar
                </Botao>
              </div>
            </Campo>

            {buscou && existente && (
              <div className="space-y-3 rounded-xl border border-marca-200 bg-marca-50/40 p-4">
                <Aviso tipo="info" titulo="Docente já cadastrado no sistema">
                  Nenhum registro novo será criado (RN-008).
                </Aviso>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white font-semibold text-marca-700">{iniciais(existente.nome)}</span>
                  <div>
                    <p className="font-semibold">{existente.nome}</p>
                    <p className="text-xs text-slate-500">
                      {existente.codigo} · CPF {existente.cpf} · {existente.cursos.map((c) => c.codigo).join(', ')}
                    </p>
                  </div>
                </div>
                {existente.status === 'INATIVO' ? (
                  <Aviso tipo="erro">Docente inativo: não pode ser vinculado.</Aviso>
                ) : jaVinculado ? (
                  <Aviso tipo="sucesso">Já vinculado a este curso.</Aviso>
                ) : (
                  <Botao type="button" variante="primario" className="w-full" icone={<Link2 className="h-4 w-4" />} carregando={vincular.isPending} onClick={() => vincular.mutate(existente.id)}>
                    Vincular a {curso?.nome}
                  </Botao>
                )}
              </div>
            )}

            {buscou && !existente && (
              <>
                <Aviso tipo="sucesso" titulo="CPF disponível">Preencha os dados para cadastrar. A matrícula (DOC-…) é gerada automaticamente.</Aviso>
                <Campo rotulo="Nome completo" id="nome">
                  <Entrada id="nome" value={nome} onChange={(e) => setNome(e.target.value)} required minLength={3} />
                </Campo>
                <Campo rotulo="E-mail" id="email">
                  <Entrada id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </Campo>
                <Botao type="submit" variante="primario" className="w-full" icone={<UserPlus className="h-4 w-4" />} carregando={cadastrar.isPending} disabled={nome.length < 3 || !email.includes('@')}>
                  Cadastrar docente
                </Botao>
              </>
            )}
            {!buscou && (
              <p className="flex items-start gap-2 text-xs text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5" /> O CPF aparece mascarado para coordenadores (LGPD).
              </p>
            )}
          </form>
        </Cartao>

        <Cartao titulo={`Docentes vinculados · ${curso?.nome ?? ''}`}>
          {docentes.isLoading ? (
            <Carregando />
          ) : !docentes.data?.length ? (
            <Vazio titulo="Nenhum docente vinculado" />
          ) : (
            <Tabela>
              <thead>
                <tr>
                  <th className={th}>Docente</th>
                  <th className={th}>CPF</th>
                  <th className={th}>Cursos</th>
                  <th className={th}>Situação</th>
                </tr>
              </thead>
              <tbody>
                {docentes.data.map((d) => (
                  <tr key={d.id}>
                    <td className={td}>
                      <p className="font-medium">{d.nome}</p>
                      <p className="text-xs text-slate-500">{d.codigo}</p>
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{d.cpf}</td>
                    <td className={td}>{d.cursos.map((c) => c.codigo).join(', ')}</td>
                    <td className={td}>
                      {d.status === 'ATIVO' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Ativo
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-red-600">Inativo</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
          )}
        </Cartao>
      </div>
    </>
  );
}
