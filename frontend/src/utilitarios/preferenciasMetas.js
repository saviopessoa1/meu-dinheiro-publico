// "Quanto posso guardar por mês" não existe no banco: fica guardado só neste navegador
const CHAVE = 'meuDinheiro:aporteMensalReserva';

export function lerAporteMensal() {
  try {
    return localStorage.getItem(CHAVE) ?? '';
  } catch {
    return '';
  }
}

export function salvarAporteMensal(texto) {
  try {
    localStorage.setItem(CHAVE, texto);
  } catch {
    // Sem armazenamento disponível: vale só até recarregar a página
  }
}