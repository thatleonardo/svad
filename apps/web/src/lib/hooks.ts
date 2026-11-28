import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from './api';
import { useAuth } from './auth';
import type { Curso, Oferta } from './tipos';

/** Curso selecionado pelo coordenador (lembrado entre as telas). */
export function useCursoAtual() {
  const { usuario } = useAuth();
  const cursos = useQuery({ queryKey: ['cursos'], queryFn: () => api<Curso[]>('/cursos') });
  const [cursoId, setCursoId] = useState<string>(() => localStorage.getItem('svad.curso') ?? '');
  useEffect(() => {
    const lista = cursos.data ?? usuario?.cursos ?? [];
    if (lista.length && !lista.some((c) => c.id === cursoId)) setCursoId(lista[0].id);
  }, [cursos.data, usuario, cursoId]);
  useEffect(() => {
    if (cursoId) localStorage.setItem('svad.curso', cursoId);
  }, [cursoId]);
  const lista = cursos.data ?? [];
  return { cursos: lista, cursoId, setCursoId, curso: lista.find((c) => c.id === cursoId) };
}

export function useOfertas(cursoId: string) {
  return useQuery({ queryKey: ['ofertas', cursoId], queryFn: () => api<Oferta[]>(`/ofertas?cursoId=${cursoId}`), enabled: !!cursoId });
}
