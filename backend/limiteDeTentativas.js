// Barra tentativas de adivinhar senha: 5 erros seguidos bloqueiam por 15 minutos.
// Fica na memória do servidor (reiniciar o backend zera a contagem).
const MAXIMO_DE_FALHAS = 5;
const JANELA_EM_MS = 15 * 60 * 1000;

const registros = new Map();

// Devolve quantos minutos faltam para liberar (0 = liberado)
export function minutosDeBloqueio(chave, agora = Date.now()) {
  const registro = registros.get(chave);
  if (!registro) return 0;
  if (registro.bloqueadoAte && registro.bloqueadoAte > agora) {
    return Math.ceil((registro.bloqueadoAte - agora) / 60000);
  }
  if (agora - registro.inicio > JANELA_EM_MS) registros.delete(chave);
  return 0;
}

export function registrarFalha(chave, agora = Date.now()) {
  const atual = registros.get(chave);
  const registro =
    atual && agora - atual.inicio <= JANELA_EM_MS ? atual : { falhas: 0, inicio: agora, bloqueadoAte: 0 };

  registro.falhas += 1;
  if (registro.falhas >= MAXIMO_DE_FALHAS) registro.bloqueadoAte = agora + JANELA_EM_MS;
  registros.set(chave, registro);

  // Limpeza para a memória não crescer sem parar
  if (registros.size > 1000) {
    for (const [outraChave, valor] of registros) {
      if (agora - valor.inicio > JANELA_EM_MS) registros.delete(outraChave);
    }
  }
}

export const limparFalhas = (chave) => registros.delete(chave);