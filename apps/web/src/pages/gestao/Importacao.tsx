import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { CheckCircle2, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { DragEvent, useRef, useState } from 'react';
import { useToast } from '../../components/Toast';
import { Aviso, Botao, CabecalhoPagina, Cartao, Tabela, td, th } from '../../components/ui';
import { api, ErroApi } from '../../lib/api';
import { dataHoraBr } from '../../lib/formato';

interface Importacao {
  id: string;
  arquivoNome: string;
  linhasTotal: number;
  linhasOk: number;
  linhasErro: number;
  erros: { linha: number; erro: string }[] | null;
  criadaEm: string;
  ofertasCriadas?: number;
}

/** RF-001 / US-12: importação inicial (artefato 04, seção 5.18). */
export default function ImportacaoPagina() {
  const qc = useQueryClient();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);
  const [resultado, setResultado] = useState<Importacao | null>(null);
  const historico = useQuery({ queryKey: ['importacoes'], queryFn: () => api<Importacao[]>('/importacoes') });

  const enviar = useMutation({
    mutationFn: (arquivo: File) => {
      const fd = new FormData();
      fd.append('arquivo', arquivo);
      return api<Importacao>('/importacoes', { method: 'POST', corpo: fd });
    },
    onSuccess: (r) => {
      setResultado(r);
      toast.mostrar({ tipo: 'sucesso', titulo: 'Importação concluída', texto: `${r.ofertasCriadas} oferta(s) nova(s), ${r.linhasErro} linha(s) rejeitada(s).` });
      void qc.invalidateQueries({ queryKey: ['importacoes'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Arquivo não importado', texto: (e as ErroApi).message }),
  });

  const soltar = (e: DragEvent) => {
    e.preventDefault();
    setArrastando(false);
    const f = e.dataTransfer.files[0];
    if (f) enviar.mutate(f);
  };
  const ultima = resultado ?? historico.data?.[0];

  return (
    <>
      <CabecalhoPagina titulo="Importação do sistema acadêmico" subtitulo="Cursos, disciplinas e ofertas. A chave é o código da disciplina: reimportar atualiza sem duplicar." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Cartao titulo="Enviar arquivo">
          <div className="p-5">
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setArrastando(true);
              }}
              onDragLeave={() => setArrastando(false)}
              onDrop={soltar}
              className={clsx(
                'flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition',
                arrastando ? 'border-marca-500 bg-marca-50' : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50',
              )}
            >
              <UploadCloud className="h-8 w-8 text-marca-600" />
              <span className="font-semibold text-slate-800">{enviar.isPending ? 'Importando…' : 'Arraste o arquivo CSV ou XLSX'}</span>
              <span className="text-sm text-slate-500">ou clique para selecionar · máx. 10 MB</span>
            </button>
            <input ref={input} type="file" accept=".csv,.xlsx" className="hidden" onChange={(e) => e.target.files?.[0] && enviar.mutate(e.target.files[0])} />
            <p className="mt-3 text-xs text-slate-500">
              Colunas: <code>codigo_disciplina</code>, <code>nome_disciplina</code>, <code>carga_horaria</code>, <code>codigo_curso</code>, <code>nome_curso</code>, <code>turma</code> e, opcional,{' '}
              <code>aulas_semanais</code>.
            </p>
          </div>
        </Cartao>
        <Cartao titulo="Última importação">
          <div className="p-5">
            {!ultima ? (
              <p className="text-sm text-slate-500">Nenhuma importação ainda.</p>
            ) : (
              <>
                <Aviso tipo={ultima.linhasErro ? 'alerta' : 'sucesso'} titulo={ultima.arquivoNome}>
                  {dataHoraBr(ultima.criadaEm)} · {ultima.linhasTotal} linhas · <strong>{ultima.linhasOk} aceitas</strong> · {ultima.linhasErro} rejeitadas
                </Aviso>
                {!!ultima.erros?.length && (
                  <div className="mt-4">
                    <Tabela>
                      <thead>
                        <tr>
                          <th className={th}>Linha</th>
                          <th className={th}>Erro</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ultima.erros.map((e) => (
                          <tr key={e.linha}>
                            <td className={td}>{e.linha}</td>
                            <td className={td}>{e.erro}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Tabela>
                  </div>
                )}
              </>
            )}
          </div>
        </Cartao>
      </div>
      {!!historico.data?.length && (
        <Cartao titulo="Histórico" className="mt-6">
          <ul className="divide-y divide-slate-100">
            {historico.data.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                {h.linhasErro ? <FileSpreadsheet className="h-4 w-4 text-amber-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                <span className="flex-1 font-medium">{h.arquivoNome}</span>
                <span className="text-slate-500">{h.linhasOk}/{h.linhasTotal} linhas</span>
                <span className="text-xs text-slate-400">{dataHoraBr(h.criadaEm)}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
      <div className="mt-6 flex justify-end">
        <a href="/modelo-importacao.csv" download>
          <Botao variante="fantasma" icone={<FileSpreadsheet className="h-4 w-4" />}>
            Baixar modelo CSV
          </Botao>
        </a>
      </div>
    </>
  );
}
