import { Horario } from './horario';

describe('Horario', () => {
  const ter19 = Horario.de(2, '19:00', '20:40');

  it('detecta sobreposição no mesmo dia (RN-002)', () => {
    expect(ter19.sobrepoe(Horario.de(2, '20:00', '21:00'))).toBe(true);
  });

  it('não considera aulas encostadas como choque', () => {
    expect(ter19.sobrepoe(Horario.de(2, '20:40', '22:20'))).toBe(false);
  });

  it('não há choque em dias diferentes', () => {
    expect(ter19.sobrepoe(Horario.de(4, '19:00', '20:40'))).toBe(false);
  });

  it('verifica se a aula cabe na disponibilidade (RN-015)', () => {
    expect(ter19.contidoEm(Horario.de(2, '18:00', '22:30'))).toBe(true);
    expect(ter19.contidoEm(Horario.de(2, '19:30', '22:30'))).toBe(false);
  });

  it('rejeita intervalo invertido', () => {
    expect(() => Horario.de(1, '21:00', '19:00')).toThrow();
  });
});
