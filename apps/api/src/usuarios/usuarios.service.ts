import { Injectable } from "@nestjs/common";
import type {
  ListUsuariosQuery,
  ListUsuariosResponse,
  UsuarioSummary,
  TimeSummary,
  FuncaoSummary,
} from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListUsuariosQuery): Promise<ListUsuariosResponse> {
    const usuarios = await this.prisma.usuario.findMany({
      where: {
        ativo: true,
        deletado: false,
        ...(query.funcao && {
          role: { nome: { equals: query.funcao, mode: "insensitive" } },
        }),
      },
      include: { role: { select: { nome: true } } },
      orderBy: { nome: "asc" },
    });

    return {
      data: usuarios.map(
        (u): UsuarioSummary => ({
          id: u.id.toString(),
          nome: u.nome,
          email: u.email,
          fotoUrl: u.fotoUrl,
          roleNome: u.role?.nome ?? null,
          ativo: u.ativo,
          nutshellId: u.nutshellId != null ? Number(u.nutshellId) : null,
        }),
      ),
    };
  }

  async findTimes(): Promise<{ data: TimeSummary[] }> {
    const times = await this.prisma.time.findMany({
      include: {
        membros: {
          include: { usuario: { select: { id: true, nome: true } } },
        },
      },
      orderBy: { nome: "asc" },
    });

    return {
      data: times.map((t) => ({
        id: t.id.toString(),
        nome: t.nome,
        membros: (t.membros ?? [])
          .filter((m) => m.usuario)
          .map((m) => ({
            id: m.usuario!.id.toString(),
            nome: m.usuario!.nome,
          })),
      })),
    };
  }

  async findFuncoes(): Promise<{ data: FuncaoSummary[] }> {
    const roles = await this.prisma.role.findMany({
      include: { _count: { select: { usuarios: true } } },
      orderBy: { nome: "asc" },
    });

    return {
      data: roles.map((r) => ({
        id: r.id.toString(),
        nome: r.nome,
        totalUsuarios: r._count.usuarios,
      })),
    };
  }
}
