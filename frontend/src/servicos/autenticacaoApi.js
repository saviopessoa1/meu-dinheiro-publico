import { api } from './api';

// Quem está logado agora (dá erro se não houver sessão válida)
export const buscarUsuarioAtual = async () => (await api.buscar('/api/auth/eu')).usuario;

export const entrar = (dados) => api.enviar('/api/auth/entrada', dados);
export const cadastrar = (dados) => api.enviar('/api/auth/cadastro', dados);
export const sair = () => api.enviar('/api/auth/saida', {});