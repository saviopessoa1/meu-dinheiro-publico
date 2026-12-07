import { IDEAL_PADRAO } from '../constantes/resumo';

// Ficam guardadas só neste navegador (o banco não tem tabela para isso)
const CHAVE = 'meuDinheiro:preferenciasResumo';

const padrao = () => ({ ideal: { ...IDEAL_PADRAO }, grupos: {} });

export function lerPreferencias() {
  try {
    const texto = localStorage.getItem(CHAVE);
    if (!texto) return padrao();
    const lido = JSON.parse(texto);
    return {
      ideal: { ...IDEAL_PADRAO, ...(lido.ideal ?? {}) },
      grupos: lido.grupos ?? {},
    };
  } catch {
    return padrao();
  }
}

export function salvarPreferencias(preferencias) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(preferencias));
  } catch {
    // Sem armazenamento disponível: as escolhas valem só até recarregar a página
  }
}