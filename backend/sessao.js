import { createHmac, timingSafeEqual } from 'node:crypto';

const NOME_DO_COOKIE = 'sessao_meu_dinheiro';

function obterSegredo() {
  const segredo = process.env.SEGREDO_SESSAO;
  if (!segredo || segredo.length < 32) {
    throw new Error('Defina SEGREDO_SESSAO no arquivo .env com pelo menos 32 caracteres.');
  }
  return segredo;
}

// Chamada na partida do servidor: se faltar o segredo, ele nem liga
export const verificarConfiguracaoDaSessao = () => obterSegredo();

const horasDeSessao = () => (Number(process.env.HORAS_DE_SESSAO) > 0 ? Number(process.env.HORAS_DE_SESSAO) : 8);

const assinar = (texto) => createHmac('sha256', obterSegredo()).update(texto).digest('base64url');

// O token tem o id do usuário e a validade, assinados com o segredo do servidor.
// Quem não tem o segredo não consegue criar nem alterar um token.
export function criarToken(usuarioId, agora = Date.now()) {
  const validade = agora + horasDeSessao() * 60 * 60 * 1000;
  const conteudo = Buffer.from(JSON.stringify({ u: usuarioId, e: validade })).toString('base64url');
  return `${conteudo}.${assinar(conteudo)}`;
}

// Devolve { usuarioId } se o token for autêntico e estiver dentro da validade; senão, null
export function lerToken(token, agora = Date.now()) {
  if (typeof token !== 'string') return null;
  const partes = token.split('.');
  if (partes.length !== 2) return null;

  const [conteudo, assinatura] = partes;
  const recebida = Buffer.from(assinatura);
  const esperada = Buffer.from(assinar(conteudo));
  if (recebida.length !== esperada.length || !timingSafeEqual(recebida, esperada)) return null;

  try {
    const dados = JSON.parse(Buffer.from(conteudo, 'base64url').toString('utf8'));
    if (!Number.isInteger(dados.u) || typeof dados.e !== 'number' || dados.e < agora) return null;
    return { usuarioId: dados.u };
  } catch {
    return null;
  }
}


const opcoesDoCookie = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.COOKIE_SEGURO === 'true',
  path: '/',
  maxAge: horasDeSessao() * 60 * 60 * 1000,
});

// O cookie permanece válido pelo período configurado no .env
export const enviarCookieDeSessao = (resposta, token) =>
  resposta.cookie(NOME_DO_COOKIE, token, opcoesDoCookie());

export const apagarCookieDeSessao = (resposta) => resposta.clearCookie(NOME_DO_COOKIE, opcoesDoCookie());

export function lerCookieDeSessao(requisicao) {
  const cabecalho = requisicao.headers.cookie ?? '';
  for (const parte of cabecalho.split(';')) {
    const [nome, ...resto] = parte.trim().split('=');
    if (nome === NOME_DO_COOKIE) {
      try {
        return decodeURIComponent(resto.join('='));
      } catch {
        return null;
      }
    }
  }
  return null;
}