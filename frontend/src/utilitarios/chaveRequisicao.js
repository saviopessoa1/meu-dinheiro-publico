// Gera um código aleatório de 32 letras/números para identificar cada tentativa de salvar.
// Não usa crypto.randomUUID: ele só existe em páginas seguras (https ou localhost),
// e o endereço deste projeto é http://meusistema.local.
export function gerarChaveRequisicao() {
  const sorteados = new Uint8Array(16);
  crypto.getRandomValues(sorteados);
  return Array.from(sorteados, (numero) => numero.toString(16).padStart(2, '0')).join('');
}