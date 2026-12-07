import { api } from './api';

export const buscarDividas = () => api.buscar('/api/dividas');
export const criarDivida = (dados) => api.enviar('/api/dividas', dados);
export const editarDivida = (id, dados) => api.alterar(`/api/dividas/${id}`, dados);
export const removerDivida = (id) => api.remover(`/api/dividas/${id}`);
export const registrarPagamento = (id, dados) => api.enviar(`/api/dividas/${id}/pagamentos`, dados);