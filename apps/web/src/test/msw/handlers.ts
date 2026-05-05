import { http, HttpResponse } from "msw";
import {
  type ListLeadsResponse,
  type LeadDetail,
  type ListReunioesResponse,
  type ReuniaoDetail,
  type ListVendasResponse,
  type VendaDetail,
  type ListUsuariosResponse,
  type PreVendasMetrics,
  type TimeSummary,
  type FuncaoSummary,
  type CloserIndividualMetrics,
  type CloserGerencialMetrics,
  type LeadsMetrics,
  type AtendimentoMetrics,
  type ListPermissoesResponse,
  type ListSegmentosResponse,
  type ListFunilLeadStatusesResponse,
  type ListReuniaoStatusesResponse,
  type ListWonStatusesResponse,
  type SegmentoDetalhe,
  type ListEntidadeAtributosResponse,
  type ListReunioesPendentesResponse,
  type ReuniaoFeedbackResponse,
  type PreVendasWeekly,
  type CloserWeekly,
  type FunilDashboard,
  type LeadsByCampaign,
  type MetaAdsResponse,
} from "@sales-hub/contracts";

const API_BASE = "http://localhost:4000";

// ─── Leads fixtures ───────────────────────────────────────────────────────────

export const mockLead = {
  id: "1",
  leadNumber: "42",
  nome: "João Empresário",
  email: "joao@empresa.com",
  telefone: "11999999999",
  empresa: "Empresa Ltda",
  faturamento: "500k-1M",
  source: "google",
  campaign: "leads-2024",
  possui100k: true,
  sdrName: "Ana SDR",
  status: { id: "1", status: "Novo", ordem: 1, descricao: null },
  etapa: { id: "2", nome: "Qualificado", ordem: 2, descricao: null },
  tags: ["importador"],
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: "2024-01-16T10:00:00.000Z",
};

export const mockListResponse: ListLeadsResponse = {
  data: [mockLead],
  page: 1,
  pageSize: 25,
  total: 1,
  totalPages: 1,
};

export const mockLeadDetail: LeadDetail = {
  ...mockLead,
  sourceTag: "cpc",
  pagina: "landing-v2",
  duplicado: false,
  sdrId: "10",
  closerId: "20",
  assigneeId: null,
  creatorId: "10",
};

// ─── Reunioes fixtures ────────────────────────────────────────────────────────

export const mockReuniaoSummary = {
  id: "1",
  dataAgendada: "2024-02-01T14:00:00.000Z",
  dataFinalAgendada: "2024-02-01T15:00:00.000Z",
  dataRealizada: null,
  resultado: null,
  observacoes: null,
  statusId: "1",
  linkReuniao: null,
  leadNumber: "42",
  duracao: 60,
  leadNome: "João Empresário",
  leadEmail: "joao@empresa.com",
  leadEmpresa: "Empresa Ltda",
  closerNome: "Closer Costa",
  sdrNome: "SDR Silva",
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: null,
};

export const mockReunioesListResponse: ListReunioesResponse = {
  data: [mockReuniaoSummary],
  page: 1,
  pageSize: 24,
  total: 1,
  totalPages: 1,
};

export const mockReuniaoDetail: ReuniaoDetail = {
  ...mockReuniaoSummary,
  leadId: "10",
  closerId: "20",
  sdrId: "30",
  creatorId: "5",
  linkGravacao: null,
  linkTranscricao: null,
};

// ─── Reunião Realizada fixtures ───────────────────────────────────────────────

export const mockReunioesPendentes: ListReunioesPendentesResponse = {
  data: [
    {
      id: "2",
      leadId: "10",
      leadNome: "Maria Empresária",
      leadEmpresa: "Tech Ltda",
      closerNome: "Closer Costa",
      sdrNome: "SDR Silva",
      dataAgendada: "2024-02-05T14:00:00.000Z",
      dataRealizada: "2024-02-05T15:00:00.000Z",
      resultado: "Won",
    },
  ],
  total: 1,
};

export const mockReuniaoFeedback: ReuniaoFeedbackResponse = {
  reuniaoId: "2",
  leadId: "10",
  leadNome: "Maria Empresária",
  leadEmpresa: "Tech Ltda",
  closerNome: "Closer Costa",
  sdrNome: "SDR Silva",
  dataAgendada: "2024-02-05T14:00:00.000Z",
  dataRealizada: "2024-02-05T15:00:00.000Z",
  resultado: "Won",
  observacoes: null,
  perfil: null,
};

// ─── Vendas fixtures ──────────────────────────────────────────────────────────

export const mockVendaSummary = {
  id: "1",
  dataWon: "2024-02-10T00:00:00.000Z",
  valor: "15000.00",
  produto: "Produto Premium",
  sinal: false,
  leadNumber: "42",
  leadNome: "João Empresário",
  leadEmpresa: "Empresa Ltda",
  closerNome: "Closer Costa",
  sdrNome: "SDR Silva",
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: null,
};

export const mockVendasListResponse: ListVendasResponse = {
  data: [mockVendaSummary],
  page: 1,
  pageSize: 24,
  total: 1,
  totalPages: 1,
};

export const mockVendaDetail: VendaDetail = {
  ...mockVendaSummary,
  leadId: "uuid-lead-10",
  closerId: "20",
  sdrId: "30",
  creatorId: "5",
  ownerId: "5",
  activityNutshellId: null,
};

// ─── Comercial fixtures ───────────────────────────────────────────────────────

export const mockUsuariosResponse: ListUsuariosResponse = {
  data: [
    { id: "10", nome: "SDR Ana", email: "ana@empresa.com", fotoUrl: null, roleNome: "SDR", ativo: true, nutshellId: null },
    { id: "11", nome: "SDR Bob", email: "bob@empresa.com", fotoUrl: null, roleNome: "SDR", ativo: true, nutshellId: null },
  ],
};

export const mockPreVendasMetrics: PreVendasMetrics = {
  totalRA: 20,
  totalRR: 12,
  totalNoShow: 4,
  taxaRR: 60,
  taxaNoShow: 25,
  porDia: [
    { data: "2024-01-15", ra: 5, rr: 3, noShow: 1 },
    { data: "2024-01-16", ra: 7, rr: 4, noShow: 2 },
    { data: "2024-01-17", ra: 8, rr: 5, noShow: 1 },
  ],
  porSdr: [
    { sdrId: "10", sdrNome: "SDR Ana", ra: 12, rr: 7, noShow: 2, taxaRR: 58.3, taxaNoShow: 22.2 },
    { sdrId: "11", sdrNome: "SDR Bob", ra: 8, rr: 5, noShow: 2, taxaRR: 62.5, taxaNoShow: 28.6 },
  ],
};

export const mockSdrIndividualMetrics = {
  usuario: { id: "10", nome: "SDR Ana", email: "ana@empresa.com", fotoUrl: null },
  mesAtual: { ra: 8, rr: 5, noShow: 1, taxaRR: 62.5, taxaNoShow: 16.7 },
  periodo: { ra: 20, rr: 12, noShow: 4, taxaRR: 60, taxaNoShow: 25 },
  historicoMensal: [
    { mes: "2023-11", ra: 15, rr: 9, noShow: 3 },
    { mes: "2023-12", ra: 18, rr: 11, noShow: 2 },
    { mes: "2024-01", ra: 20, rr: 12, noShow: 4 },
  ],
};

// ─── Admin / Configurações fixtures ──────────────────────────────────────────

export const mockTimesResponse: { data: TimeSummary[] } = {
  data: [
    { id: "1", nome: "Time Alpha", membros: [{ id: "10", nome: "SDR Ana" }, { id: "20", nome: "Closer Costa" }] },
    { id: "2", nome: "Time Beta", membros: [{ id: "11", nome: "SDR Bob" }] },
  ],
};

export const mockFuncoesResponse: { data: FuncaoSummary[] } = {
  data: [
    { id: "1", nome: "Closer", totalUsuarios: 2 },
    { id: "2", nome: "SDR", totalUsuarios: 4 },
  ],
};

export const mockLeadsMetrics: LeadsMetrics = {
  totalPeriodo: 350,
  porEtapa: [
    { etapaId: "1", etapaNome: "Qualificado", count: 120 },
    { etapaId: "2", etapaNome: "Proposta", count: 80 },
    { etapaId: "3", etapaNome: "Negociação", count: 40 },
  ],
  topCampaigns: [
    { campaign: "google-ads-importadores", count: 180 },
    { campaign: "meta-ads-rb", count: 120 },
    { campaign: "youtube-prospeccao", count: 50 },
  ],
  porFaturamento: [
    { faturamento: "500k-1M", count: 140 },
    { faturamento: "1M-5M", count: 90 },
    { faturamento: "250k-500k", count: 70 },
    { faturamento: "100k-250k", count: 50 },
  ],
};

export const mockAtendimentoMetrics: AtendimentoMetrics = {
  leadsTotal: 350,
  raTotal: 42,
  rrTotal: 28,
  noshowTotal: 8,
  wonTotal: 10,
  taxaRA: 12.0,
  taxaRR: 66.7,
  taxaNoShow: 22.2,
  avgLeadToRaDays: 4.5,
  avgLeadToWonDays: 22.3,
};

export const mockCloserGerencialMetrics: CloserGerencialMetrics = {
  totalRR: 14,
  totalWon: 5,
  valorTotal: "75000.00",
  taxaWon: 35.7,
  porCloser: [
    { closerId: "20", closerNome: "Closer Costa", rr: 8, won: 3, valorTotal: "45000.00", taxaWon: 37.5 },
    { closerId: "21", closerNome: "Closer Lima", rr: 6, won: 2, valorTotal: "30000.00", taxaWon: 33.3 },
  ],
};

export const mockCloserIndividualMetrics: CloserIndividualMetrics = {
  usuario: { id: "20", nome: "Closer Costa", email: "costa@empresa.com", fotoUrl: null },
  mesAtual: { rr: 8, won: 3, valorTotal: "45000.00", taxaWon: 37.5 },
  periodo: { rr: 20, won: 8, valorTotal: "120000.00", taxaWon: 40 },
  historicoMensal: [
    { mes: "2023-11", rr: 6, won: 2, valorTotal: "30000.00" },
    { mes: "2023-12", rr: 9, won: 4, valorTotal: "60000.00" },
    { mes: "2024-01", rr: 8, won: 3, valorTotal: "45000.00" },
  ],
};

export const mockPermissoesLeads: ListPermissoesResponse = {
  data: [
    { id: "1", usuarioId: "10", segmentoId: null, timeId: null, roleId: null, escopo: "proprio", relacaoTipo: "none" },
    { id: "2", usuarioId: "11", segmentoId: null, timeId: "1", roleId: null, escopo: "time", relacaoTipo: "none" },
  ],
};

export const mockSegmentos: ListSegmentosResponse = {
  data: [
    { id: "1", nome: "Importadores", descricao: null, entidadeTipo: "lead", ativo: true },
    { id: "2", nome: "PME", descricao: "Pequenas e médias empresas", entidadeTipo: "lead", ativo: true },
  ],
};

// ─── Segmentos admin fixtures ─────────────────────────────────────────────────

export const mockSegmentosAdmin: ListSegmentosResponse = {
  data: [
    { id: "1", nome: "Importadores", descricao: null, entidadeTipo: "lead", ativo: true },
    { id: "2", nome: "PME", descricao: "Pequenas e médias empresas", entidadeTipo: "lead", ativo: false },
  ],
};

export const mockSegmentoDetalhe: SegmentoDetalhe = {
  id: "1",
  nome: "Importadores",
  descricao: null,
  entidadeTipo: "lead",
  ativo: true,
  grupos: [
    {
      ordem: 0,
      condicoes: [{ atributoId: "1", operador: "=", valor: "importador" }],
    },
  ],
};

export const mockAtributos: ListEntidadeAtributosResponse = {
  data: [
    {
      id: "1",
      code: "faturamento",
      label: "Faturamento",
      dadoTipo: "enum",
      operadores: ["=", "!="],
      opcoes: [
        { valor: "500k-1M", label: "500k–1M" },
        { valor: "1M-5M", label: "1M–5M" },
      ],
    },
    {
      id: "2",
      code: "possui100k",
      label: "Possui 100k",
      dadoTipo: "boolean",
      operadores: ["="],
      opcoes: null,
    },
  ],
};

// ─── Funil fixtures ───────────────────────────────────────────────────────────

export const mockLeadStatuses: ListFunilLeadStatusesResponse = {
  data: [
    { id: "1", status: "Novo", ordem: 1, descricao: null },
    { id: "2", status: "Qualificado", ordem: 2, descricao: null },
    { id: "3", status: "Sem Contato", ordem: 3, descricao: null },
  ],
};

export const mockReuniaoStatuses: ListReuniaoStatusesResponse = {
  data: [
    { id: "1", label: "Agendada", ordem: 1 },
    { id: "2", label: "Realizada", ordem: 2 },
    { id: "3", label: "No-Show", ordem: 3 },
  ],
};

export const mockWonStatuses: ListWonStatusesResponse = {
  data: [
    { id: "1", nome: "Ativo", ordem: 1 },
    { id: "2", nome: "Cancelado", ordem: 2 },
  ],
};

// ─── Weekly fixtures ──────────────────────────────────────────────────────────

export const mockPreVendasWeekly: PreVendasWeekly = {
  week: { start: "2024-01-15", end: "2024-01-21" },
  days: [
    { date: "2024-01-15", dayName: "Seg", ra: 3, rr: 2, noshow: 0 },
    { date: "2024-01-16", dayName: "Ter", ra: 5, rr: 3, noshow: 1 },
    { date: "2024-01-17", dayName: "Qua", ra: 4, rr: 3, noshow: 0 },
    { date: "2024-01-18", dayName: "Qui", ra: 2, rr: 1, noshow: 1 },
    { date: "2024-01-19", dayName: "Sex", ra: 6, rr: 4, noshow: 0 },
    { date: "2024-01-20", dayName: "Sáb", ra: 0, rr: 0, noshow: 0 },
    { date: "2024-01-21", dayName: "Dom", ra: 0, rr: 0, noshow: 0 },
  ],
  totals: { ra: 20, rr: 13, noshow: 2 },
};

export const mockCloserWeekly: CloserWeekly = {
  week: { start: "2024-01-15", end: "2024-01-21" },
  days: [
    { date: "2024-01-15", dayName: "Seg", rr: 2, won: 1, valorTotal: "15000.00" },
    { date: "2024-01-16", dayName: "Ter", rr: 3, won: 2, valorTotal: "30000.00" },
    { date: "2024-01-17", dayName: "Qua", rr: 3, won: 1, valorTotal: "12000.00" },
    { date: "2024-01-18", dayName: "Qui", rr: 1, won: 0, valorTotal: "0.00" },
    { date: "2024-01-19", dayName: "Sex", rr: 4, won: 2, valorTotal: "25000.00" },
    { date: "2024-01-20", dayName: "Sáb", rr: 0, won: 0, valorTotal: "0.00" },
    { date: "2024-01-21", dayName: "Dom", rr: 0, won: 0, valorTotal: "0.00" },
  ],
  totals: { rr: 13, won: 6, valorTotal: "82000.00" },
};

// ─── Funil Comercial fixtures ────────────────────────────────────────────────

export const mockFunilDashboard: FunilDashboard = {
  faturamentoTotal: 1_384_403,
  faturamentoLiquido: 1_360_283,
  faturamentoBlack: 750_000,
  faturamentoXp: 634_403,
  totalSpend: 0,
  metaGlobal: 1_600_000,
  wonCountTotal: 200,
  wonCountBlack: 100,
  wonCountXp: 100,
};

export const mockLeadsByCampaign: LeadsByCampaign = {
  data: [
    { campaign: "1Novos5SimulaMQL1", mql1: 80, mql2: 25, mql3: 10, desqualificado: 30, total: 145 },
    { campaign: "COMPARTILHADO14Dinst", mql1: 60, mql2: 20, mql3: 8, desqualificado: 25, total: 113 },
    { campaign: "ATACADOQUANTIDADE", mql1: 40, mql2: 15, mql3: 5, desqualificado: 20, total: 80 },
  ],
};

export const mockMetaAdsResponse: MetaAdsResponse = {
  ads: [
    {
      campaign_name: "1Novos5SimulaMQL1",
      adset_name: "Adset A",
      ad_name: "Ad 01",
      spend: 12500.5,
      impressions: 250000,
      clicks: 5000,
    },
    {
      campaign_name: "COMPARTILHADO14Dinst",
      adset_name: "Adset B",
      ad_name: "Ad 02",
      spend: 8000.25,
      impressions: 180000,
      clicks: 3500,
    },
  ],
  daily: [],
};

// ─── Handlers padrão ──────────────────────────────────────────────────────────

export const handlers = [
  // ── Leads ──────────────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/leads`, () => {
    return HttpResponse.json(mockListResponse);
  }),

  http.get(`${API_BASE}/api/leads/:leadNumber`, ({ params }) => {
    const { leadNumber } = params;
    if (leadNumber === "999") {
      return HttpResponse.json(
        { statusCode: 404, message: "Lead #999 não encontrado" },
        { status: 404 },
      );
    }
    return HttpResponse.json(mockLeadDetail);
  }),

  // ── Reunioes ───────────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/reunioes`, () => {
    return HttpResponse.json(mockReunioesListResponse);
  }),

  http.get(`${API_BASE}/api/reunioes/realizada/pendentes`, () => {
    return HttpResponse.json(mockReunioesPendentes);
  }),

  http.get(`${API_BASE}/api/reunioes/:id/feedback`, ({ params }) => {
    const { id } = params;
    if (id === "999") {
      return HttpResponse.json({ statusCode: 404, message: "Reunião não encontrada" }, { status: 404 });
    }
    return HttpResponse.json(mockReuniaoFeedback);
  }),

  http.put(`${API_BASE}/api/reunioes/:id/feedback`, async () => {
    return HttpResponse.json({ ok: true });
  }),

  http.get(`${API_BASE}/api/reunioes/:id`, ({ params }) => {
    const { id } = params;
    if (id === "999") {
      return HttpResponse.json(
        { statusCode: 404, message: "Reunião #999 não encontrada" },
        { status: 404 },
      );
    }
    return HttpResponse.json(mockReuniaoDetail);
  }),

  http.patch(`${API_BASE}/api/reunioes/:id`, async ({ request }) => {
    const body = await request.json() as Record<string, unknown>;
    return HttpResponse.json({
      ...mockReuniaoDetail,
      statusId: (body.statusId as string) ?? mockReuniaoDetail.statusId,
      resultado: (body.resultado as string | null) ?? mockReuniaoDetail.resultado,
      dataRealizada: (body.dataRealizada as string | null) ?? mockReuniaoDetail.dataRealizada,
    });
  }),

  // ── Vendas ─────────────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/vendas`, () => {
    return HttpResponse.json(mockVendasListResponse);
  }),

  http.get(`${API_BASE}/api/vendas/:id`, ({ params }) => {
    const { id } = params;
    if (id === "999") {
      return HttpResponse.json(
        { statusCode: 404, message: "Venda #999 não encontrada" },
        { status: 404 },
      );
    }
    return HttpResponse.json(mockVendaDetail);
  }),

  // ── Usuarios ───────────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/usuarios`, () => {
    return HttpResponse.json(mockUsuariosResponse);
  }),
  http.get(`${API_BASE}/api/usuarios/times`, () => {
    return HttpResponse.json(mockTimesResponse);
  }),
  http.get(`${API_BASE}/api/usuarios/funcoes`, () => {
    return HttpResponse.json(mockFuncoesResponse);
  }),

  // ── Metrics ────────────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/metrics/prevendas`, () => {
    return HttpResponse.json(mockPreVendasMetrics);
  }),
  http.get(`${API_BASE}/api/metrics/prevendas/individual/:userId`, () => {
    return HttpResponse.json(mockSdrIndividualMetrics);
  }),
  http.get(`${API_BASE}/api/metrics/leads`, () => {
    return HttpResponse.json(mockLeadsMetrics);
  }),
  http.get(`${API_BASE}/api/metrics/atendimento`, () => {
    return HttpResponse.json(mockAtendimentoMetrics);
  }),
  http.get(`${API_BASE}/api/metrics/closer/gerencial`, () => {
    return HttpResponse.json(mockCloserGerencialMetrics);
  }),
  http.get(`${API_BASE}/api/metrics/closer/individual/:userId`, () => {
    return HttpResponse.json(mockCloserIndividualMetrics);
  }),
  http.get(`${API_BASE}/api/metrics/prevendas/weekly`, () => {
    return HttpResponse.json(mockPreVendasWeekly);
  }),
  http.get(`${API_BASE}/api/metrics/closer/weekly`, () => {
    return HttpResponse.json(mockCloserWeekly);
  }),
  http.get(`${API_BASE}/api/metrics/funil/dashboard`, () => {
    return HttpResponse.json(mockFunilDashboard);
  }),
  http.get(`${API_BASE}/api/metrics/funil/leads-by-campaign`, () => {
    return HttpResponse.json(mockLeadsByCampaign);
  }),
  http.post(`${API_BASE}/api/meta-ads/insights`, () => {
    return HttpResponse.json(mockMetaAdsResponse);
  }),

  // ── Permissões ─────────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/permissoes`, ({ request }) => {
    const url = new URL(request.url);
    const tipo = url.searchParams.get("tipo");
    if (tipo?.startsWith("lead.")) return HttpResponse.json(mockPermissoesLeads);
    return HttpResponse.json({ data: [] });
  }),
  http.get(`${API_BASE}/api/permissoes/segmentos`, () => {
    return HttpResponse.json(mockSegmentos);
  }),
  http.put(`${API_BASE}/api/permissoes`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  // ── Funil ──────────────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/funil/lead-statuses`, () => {
    return HttpResponse.json(mockLeadStatuses);
  }),
  http.post(`${API_BASE}/api/funil/lead-statuses`, () => {
    return HttpResponse.json({ id: "99", status: "Novo Status", ordem: 99, descricao: null }, { status: 201 });
  }),
  http.put(`${API_BASE}/api/funil/lead-statuses/reorder`, () => {
    return HttpResponse.json({ success: true });
  }),
  http.put(`${API_BASE}/api/funil/lead-statuses/:id`, () => {
    return HttpResponse.json({ id: "1", status: "Atualizado", ordem: 1, descricao: null });
  }),
  http.delete(`${API_BASE}/api/funil/lead-statuses/:id`, () => {
    return HttpResponse.json({ success: true });
  }),
  http.get(`${API_BASE}/api/funil/reuniao-statuses`, () => {
    return HttpResponse.json(mockReuniaoStatuses);
  }),
  http.post(`${API_BASE}/api/funil/reuniao-statuses`, () => {
    return HttpResponse.json({ id: "99", label: "Novo", ordem: 99 }, { status: 201 });
  }),
  http.put(`${API_BASE}/api/funil/reuniao-statuses/reorder`, () => {
    return HttpResponse.json({ success: true });
  }),
  http.put(`${API_BASE}/api/funil/reuniao-statuses/:id`, () => {
    return HttpResponse.json({ id: "1", label: "Atualizado", ordem: 1 });
  }),
  http.delete(`${API_BASE}/api/funil/reuniao-statuses/:id`, () => {
    return HttpResponse.json({ success: true });
  }),
  http.get(`${API_BASE}/api/funil/won-statuses`, () => {
    return HttpResponse.json(mockWonStatuses);
  }),
  http.post(`${API_BASE}/api/funil/won-statuses`, () => {
    return HttpResponse.json({ id: "99", nome: "Novo", ordem: 99 }, { status: 201 });
  }),
  http.put(`${API_BASE}/api/funil/won-statuses/reorder`, () => {
    return HttpResponse.json({ success: true });
  }),
  http.put(`${API_BASE}/api/funil/won-statuses/:id`, () => {
    return HttpResponse.json({ id: "1", nome: "Atualizado", ordem: 1 });
  }),
  http.delete(`${API_BASE}/api/funil/won-statuses/:id`, () => {
    return HttpResponse.json({ success: true });
  }),

  // ── Segmentos admin ────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/segmentos`, () => {
    return HttpResponse.json(mockSegmentosAdmin);
  }),
  http.get(`${API_BASE}/api/segmentos/atributos`, () => {
    return HttpResponse.json(mockAtributos);
  }),
  http.get(`${API_BASE}/api/segmentos/:id`, ({ params }) => {
    const { id } = params;
    if (id === "999") {
      return HttpResponse.json({ statusCode: 404, message: "Segmento não encontrado" }, { status: 404 });
    }
    return HttpResponse.json(mockSegmentoDetalhe);
  }),
  http.post(`${API_BASE}/api/segmentos`, async () => {
    return HttpResponse.json(mockSegmentoDetalhe, { status: 201 });
  }),
  http.put(`${API_BASE}/api/segmentos/:id`, async () => {
    return HttpResponse.json(mockSegmentoDetalhe);
  }),
  http.delete(`${API_BASE}/api/segmentos/:id`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  // ── Auth ───────────────────────────────────────────────────────────────────
  http.get(`${API_BASE}/api/auth/me`, () => {
    return HttpResponse.json({
      id: "42",
      email: "vendedor@metodo12p.com.br",
      name: "João Vendedor",
      role: "sdr",
      avatarUrl: null,
    });
  }),

  http.post(`${API_BASE}/api/auth/logout`, () => {
    return HttpResponse.json({ message: "Sessão encerrada com sucesso" });
  }),
];
