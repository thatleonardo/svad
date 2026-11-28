import { PapelUsuario } from '@prisma/client';

/** Dados do usuário autenticado (payload do JWT de acesso). */
export interface UsuarioAutenticado {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
}
