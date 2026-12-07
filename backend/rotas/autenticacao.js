import { Router } from 'express';
import { conexoesBanco } from '../db.js';
import { exigirAutenticacao } from '../exigirAutenticacao.js';
import { limparFalhas, minutosDeBloqueio, registrarFalha } from '../limiteDeTentativas.js';
import { conferirSenha, gerarHashDaSenha, obterHashDeMentira } from '../senhas.js';
import { apagarCookieDeSessao, criarToken, enviarCookieDeSessao } from '../sessao.js';
import { validarCadastro, validarEntrada } from '../validacoes.js';

export const rotasAutenticacao = Router();

// POST /api/auth/cadastro  { nome, email, senha }
rotasAutenticacao.post('/cadastro', async (requisicao, resposta) => {
  const { erro, dados } = validarCadastro(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  try {
    const hash = await gerarHashDaSenha(dados.senha);
    // Cada cadastro gera uma conta nova, isolada dos dados dos demais usuarios.
    // A migracao de contas de teste deve ser feita pelo administrador fora desta rota.
    const [resultado] = await conexoesBanco.query(
      'INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)',
      [dados.nome, dados.email, hash]
    );
    const usuarioId = resultado.insertId;

    enviarCookieDeSessao(resposta, criarToken(usuarioId));
    resposta.status(201).json({ usuario: { id: usuarioId, nome: dados.nome, email: dados.email } });
  } catch (erroBanco) {
    if (erroBanco.code === '23505') {
      return resposta.status(409).json({ erro: 'Este e-mail já está cadastrado no Meu Dinheiro.' });
    }
    console.error('Erro ao criar conta:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível criar a conta.' });
  }
});

// POST /api/auth/entrada  { email, senha }
rotasAutenticacao.post('/entrada', async (requisicao, resposta) => {
  const { erro, dados } = validarEntrada(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  const chaveDoLimite = `${requisicao.ip}|${dados.email}`;
  const minutos = minutosDeBloqueio(chaveDoLimite);
  if (minutos > 0) {
    return resposta.status(429).json({ erro: `Muitas tentativas. Tente novamente em ${minutos} minuto(s).` });
  }

  try {
    const [usuarios] = await conexoesBanco.query(
      'SELECT id, nome, email, senha_hash, ativo FROM usuarios WHERE email = ?',
      [dados.email]
    );
    const usuario = usuarios[0];

    // Se o e-mail não existe, confere contra um hash de mentira (mesmo tempo de resposta)
    const hash = usuario ? usuario.senha_hash : await obterHashDeMentira();
    const senhaCorreta = await conferirSenha(dados.senha, hash);

    if (!usuario || !usuario.ativo || !senhaCorreta) {
      registrarFalha(chaveDoLimite);
      return resposta.status(401).json({ erro: 'E-mail ou senha incorretos. Tente novamente.' });
    }

    limparFalhas(chaveDoLimite);
    enviarCookieDeSessao(resposta, criarToken(usuario.id));
    resposta.json({ usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email } });
  } catch (erroBanco) {
    console.error('Erro ao entrar:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível entrar agora.' });
  }
});

// POST /api/auth/saida
rotasAutenticacao.post('/saida', (requisicao, resposta) => {
  apagarCookieDeSessao(resposta);
  resposta.json({ ok: true });
});

// GET /api/auth/eu -> quem está logado (o frontend usa ao abrir o site)
rotasAutenticacao.get('/eu', exigirAutenticacao, async (requisicao, resposta) => {
  try {
    const [usuarios] = await conexoesBanco.query('SELECT id, nome, email, ativo FROM usuarios WHERE id = ?', [
      requisicao.usuarioId,
    ]);
    const usuario = usuarios[0];

    if (!usuario || !usuario.ativo) {
      apagarCookieDeSessao(resposta);
      return resposta.status(401).json({ erro: 'Sessão expirada. Entre novamente.' });
    }
    resposta.json({ usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email } });
  } catch (erroBanco) {
    console.error('Erro ao buscar o usuário:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível verificar a sessão.' });
  }
});