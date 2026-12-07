import { api } from './api';
export const buscarFinanceiro = () => api.buscar('/api/financeiro');
export const cadastrarConta = (dados) => api.enviar('/api/financeiro/contas', dados);
export const cadastrarCartao = (dados) => api.enviar('/api/financeiro/cartoes', dados);
export const registrarPixCredito = (dados) => api.enviar('/api/financeiro/pix-credito', dados);
export const fecharFatura = (id) => api.enviar(`/api/financeiro/faturas/${id}/fechar`, {});
export const pagarFatura = (id, dados) => api.enviar(`/api/financeiro/faturas/${id}/pagar`, dados);
export const buscarItensFatura = (id) => api.buscar(`/api/financeiro/faturas/${id}/itens`);
