import { api } from './api';

// mes no formato "2026-10"
export const buscarResumo = (mes) => api.buscar(`/api/resumo?periodo=${encodeURIComponent(mes)}`);