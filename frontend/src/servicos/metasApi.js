import { api } from './api';

// Reserva de emergência
export const buscarReserva = () => api.buscar('/api/reserva');
export const salvarReserva = (dados) => api.alterar('/api/reserva', dados);
export const registrarAporteNaReserva = (dados) => api.enviar('/api/reserva/aportes', dados);

// Metas
export const buscarMetas = () => api.buscar('/api/metas');
export const criarMeta = (dados) => api.enviar('/api/metas', dados);
export const editarMeta = (id, dados) => api.alterar(`/api/metas/${id}`, dados);
export const removerMeta = (id) => api.remover(`/api/metas/${id}`);
export const registrarAporteNaMeta = (id, dados) => api.enviar(`/api/metas/${id}/aportes`, dados);