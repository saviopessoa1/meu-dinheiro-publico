import { lerCookieDeSessao, lerToken } from './sessao.js';

// Libera a rota só para quem tem uma sessão válida e guarda o id do usuário na requisição
export function exigirAutenticacao(requisicao, resposta, proximo) {
  const dados = lerToken(lerCookieDeSessao(requisicao));
  if (!dados) return resposta.status(401).json({ erro: 'Sessão expirada. Entre novamente.' });

  requisicao.usuarioId = dados.usuarioId;
  proximo();
}

// Pedidos que alteram dados só valem se vierem do nosso frontend (proteção extra contra CSRF)
export function exigirOrigemConfiavel(origemPermitida) {
  return (requisicao, resposta, proximo) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(requisicao.method)) return proximo();

    const origem = requisicao.headers.origin;
    if (origem && origem !== origemPermitida) {
      return resposta.status(403).json({ erro: 'Origem não autorizada.' });
    }
    proximo();
  };
}