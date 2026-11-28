import ExcelJS from 'exceljs';
import { lerPlanilha, validarLinha } from './leitor-planilha';

/** CT-U06 — Importação (RF-001) */
describe('leitor de planilha', () => {
  const csv = 'codigo_disciplina;nome_disciplina;carga_horaria;codigo_curso;nome_curso;turma\nesw201;Programação Web;80;ESW;Engenharia de Software;a\n;Sem código;40;ESW;Eng;A\nESW203;Testes;80h;ESW;Eng;A\n';

  it('lê CSV com ponto e vírgula e normaliza códigos', async () => {
    const linhas = await lerPlanilha(Buffer.from(csv), 'oferta.csv');
    expect(linhas).toHaveLength(3);
    const v = validarLinha(linhas[0], 2);
    expect(v).toMatchObject({ codigoDisciplina: 'ESW201', turma: 'A', cargaHoraria: 80, aulasSemanais: 2 });
  });

  it('rejeita linhas inválidas informando o motivo e a linha', async () => {
    const linhas = await lerPlanilha(Buffer.from(csv), 'oferta.csv');
    expect(validarLinha(linhas[1], 3)).toEqual({ linha: 3, erro: 'Código de disciplina vazio' });
    expect(validarLinha(linhas[2], 4)).toEqual({ linha: 4, erro: 'Carga horária inválida ("80h")' });
  });

  it('lê XLSX', async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('ofertas');
    ws.addRow(['codigo_disciplina', 'nome_disciplina', 'carga_horaria', 'codigo_curso', 'nome_curso', 'turma', 'aulas_semanais']);
    ws.addRow(['ADM301', 'Marketing', 40, 'ADM', 'Administração', 'B', 1]);
    const linhas = await lerPlanilha(Buffer.from(await wb.xlsx.writeBuffer()), 'oferta.xlsx');
    expect(validarLinha(linhas[0], 2)).toMatchObject({ codigoDisciplina: 'ADM301', aulasSemanais: 1 });
  });

  it('acusa colunas obrigatórias ausentes e formato não suportado', async () => {
    await expect(lerPlanilha(Buffer.from('codigo;nome\nA;B'), 'x.csv')).rejects.toThrow(/Colunas obrigatórias ausentes/);
    await expect(lerPlanilha(Buffer.from(''), 'x.pdf')).rejects.toThrow(/Formato não suportado/);
  });
});
