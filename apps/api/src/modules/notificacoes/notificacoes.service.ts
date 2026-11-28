import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PapelUsuario } from '@prisma/client';
import { EVENTOS } from '../../common/eventos';
import { PrismaService, Tx } from '../../common/prisma/prisma.service';

export interface NovaNotificacao {
  tipo: 'CONFLITO' | 'CONFLITO_RESOLVIDO' | 'DEVOLUCAO' | 'SOLICITACAO' | 'SOLICITACAO_DECIDIDA' | 'INATIVACAO' | 'IMPORTACAO';
  titulo: string;
  mensagem: string;
  link?: string;
}

/** RF-025 / RN-012: grava a notificação e a publica em tempo real (o gateway WebSocket escuta o evento). */
@Injectable()
export class NotificacoesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventos: EventEmitter2,
  ) {}

  async notificar(usuarioIds: string[], n: NovaNotificacao, tx: Tx = this.prisma) {
    const unicos = [...new Set(usuarioIds.filter(Boolean))];
    const criadas = await Promise.all(unicos.map((usuarioId) => tx.notificacao.create({ data: { usuarioId, ...n } })));
    // publicado depois do commit pelo chamador? O registro já existe; a entrega é best-effort.
    setImmediate(() => criadas.forEach((c) => this.eventos.emit(EVENTOS.notificacaoCriada, c)));
    return criadas.length;
  }

  coordenadoresDosCursos(cursoIds: string[], tx: Tx = this.prisma) {
    return tx.coordenacaoCurso
      .findMany({ where: { cursoId: { in: cursoIds } }, select: { usuarioId: true } })
      .then((l) => l.map((x) => x.usuarioId));
  }

  usuariosComPapel(papel: PapelUsuario, tx: Tx = this.prisma) {
    return tx.usuario.findMany({ where: { papel, ativo: true }, select: { id: true } }).then((l) => l.map((x) => x.id));
  }

  async usuarioDoDocente(docenteId: string, tx: Tx = this.prisma) {
    const d = await tx.docente.findUnique({ where: { id: docenteId }, select: { usuarioId: true } });
    return d?.usuarioId ?? null;
  }

  listar(usuarioId: string) {
    return this.prisma.notificacao.findMany({ where: { usuarioId }, orderBy: { criadaEm: 'desc' }, take: 50 });
  }

  marcarLida(usuarioId: string, id: string) {
    return this.prisma.notificacao.updateMany({ where: { id, usuarioId, lidaEm: null }, data: { lidaEm: new Date() } });
  }

  marcarTodasLidas(usuarioId: string) {
    return this.prisma.notificacao.updateMany({ where: { usuarioId, lidaEm: null }, data: { lidaEm: new Date() } });
  }
}
