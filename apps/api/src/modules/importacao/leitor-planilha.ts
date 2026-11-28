import ExcelJS from 'exceljs';

/** Colunas esperadas no arquivo exportado do sistema acadêmico principal (RF-001). */
export const COLUNAS = ['codigo_disciplina', 'nome_disciplina', 'carga_horaria', 'codigo_curso', 'nome_curso', 'turma'] as const;
export const COLUNA_OPCIONAL = 'aulas_semanais';

export type LinhaBruta = Record<string, string>;

export interface LinhaValida {
  linha: number;
  codigoDisciplina: string;
  nomeDisciplina: string;
  cargaHoraria: number;
  codigoCurso: string;
  nomeCurso: string;
  turma: string;
  aulasSemanais: number;
}

export interface ErroLinha {
  linha: number;
  erro: string;
}

/** Lê CSV (separador ; ou ,) ou XLSX e devolve as linhas como objetos indexados pelo cabeçalho. */
export async function lerPlanilha(buffer: Buffer, nomeArquivo: string): Promise<LinhaBruta[]> {
  if (/\.xlsx$/i.test(nomeArquivo)) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const linhas: string[][] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      const valores = (row.values as unknown[]).slice(1).map((v) => (v == null ? '' : String(typeof v === 'object' && 'text' in (v as object) ? (v as { text: string }).text : v)));
      linhas.push(valores);
    });
    return montar(linhas);
  }
  if (/\.csv$/i.test(nomeArquivo)) {
    const bruto = buffer.toString('utf-8');
    const texto = bruto.charCodeAt(0) === 0xfeff ? bruto.slice(1) : bruto; // remove BOM do Excel
    const separador = (texto.split(/\r?\n/)[0].match(/;/g)?.length ?? 0) > 0 ? ';' : ',';
    const linhas = texto
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .map((l) => l.split(separador).map((c) => c.trim().replace(/^"(.*)"$/, '$1')));
    return montar(linhas);
  }
  throw new Error('Formato não suportado. Envie um arquivo .csv ou .xlsx.');
}

function montar(linhas: string[][]): LinhaBruta[] {
  if (linhas.length === 0) return [];
  const cabecalho = linhas[0].map((c) => c.trim().toLowerCase());
  const faltando = COLUNAS.filter((c) => !cabecalho.includes(c));
  if (faltando.length) throw new Error(`Colunas obrigatórias ausentes: ${faltando.join(', ')}.`);
  return linhas.slice(1).map((l) => Object.fromEntries(cabecalho.map((c, i) => [c, (l[i] ?? '').trim()])));
}

/** Valida uma linha. `numero` é a linha no arquivo (cabeçalho = 1). */
export function validarLinha(l: LinhaBruta, numero: number): LinhaValida | ErroLinha {
  if (!l.codigo_disciplina) return { linha: numero, erro: 'Código de disciplina vazio' };
  if (!l.nome_disciplina) return { linha: numero, erro: 'Nome da disciplina vazio' };
  if (!/^\d+$/.test(l.carga_horaria ?? '') || Number(l.carga_horaria) <= 0) {
    return { linha: numero, erro: `Carga horária inválida ("${l.carga_horaria ?? ''}")` };
  }
  if (!l.codigo_curso || !l.nome_curso) return { linha: numero, erro: 'Curso sem código ou nome' };
  if (!l.turma) return { linha: numero, erro: 'Turma vazia' };
  const ch = Number(l.carga_horaria);
  const aulas = l[COLUNA_OPCIONAL] && /^\d+$/.test(l[COLUNA_OPCIONAL]) ? Number(l[COLUNA_OPCIONAL]) : Math.max(1, Math.round(ch / 40));
  return {
    linha: numero,
    codigoDisciplina: l.codigo_disciplina.toUpperCase().slice(0, 20),
    nomeDisciplina: l.nome_disciplina.slice(0, 150),
    cargaHoraria: ch,
    codigoCurso: l.codigo_curso.toUpperCase().slice(0, 20),
    nomeCurso: l.nome_curso.slice(0, 150),
    turma: l.turma.toUpperCase().slice(0, 10),
    aulasSemanais: Math.min(aulas, 6),
  };
}
