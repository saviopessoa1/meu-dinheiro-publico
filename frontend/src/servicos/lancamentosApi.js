import { api } from './api';

// periodo: "2026-10" (um mês) ou "ano-2026" (o ano todo)
export const buscarLancamentos = (periodo) =>
  api.buscar(`/api/lancamentos?periodo=${encodeURIComponent(periodo)}`);

// Meses que têm lançamentos, ex.: ["2026-10", "2026-09"]
export const buscarPeriodos = () => api.buscar('/api/lancamentos/periodos');

export const enviarLancamento = (dados) => api.enviar('/api/lancamentos', dados);
// Registra um pagamento total ou parcial de uma saída.
export const registrarPagamentoLancamento = (id, dados) =>
  api.enviar(`/api/lancamentos/${id}/pagamentos`, dados);

export const alterarLancamento = (id, dados) => api.alterar(`/api/lancamentos/${id}`, dados);
export const buscarTagsLancamento = () => api.buscar('/api/lancamentos/tags');
export const criarTagLancamento = (dados) => api.enviar('/api/lancamentos/tags', dados);

export const buscarLancamentoParaEdicao = (id) => api.buscar(`/api/lancamentos/${id}/edicao`);
export const excluirLancamento = (id) => api.remover(`/api/lancamentos/${id}`);
