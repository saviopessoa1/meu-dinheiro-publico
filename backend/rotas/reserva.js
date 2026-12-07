import { Router } from 'express';
import { conexoesBanco } from '../db.js';
import { registrarAporte } from '../aportes.js';
import { validarAporte, validarReserva } from '../validacoes.js';

export const rotasReserva = Router();

// GET /api/reserva -> perfis, parâmetros salvos e quanto já foi guardado
rotasReserva.get('/', async (requisicao, resposta) => {
  const { usuarioId } = requisicao;
  try {
    const [perfis] = await conexoesBanco.query(
      `SELECT id, nome_perfil AS nome, meses_minimos AS "mesesMinimos", meses_maximos AS "mesesMaximos"
         FROM perfis_reserva
        ORDER BY id`
    );
    const [reservas] = await conexoesBanco.query(
      `SELECT perfil_reserva_id AS "perfilId",
              custo_essencial_mensal AS "custoEssencial",
              meses_cobertura_desejada AS "mesesCobertura"
         FROM reserva_emergencia
        WHERE usuario_id = ?`,
      [usuarioId]
    );
    // O que já foi guardado é a soma dos aportes na reserva (tela Lançamentos ou botão de aporte)
    const [somas] = await conexoesBanco.query(
      `SELECT COALESCE(SUM(valor), 0) AS total
         FROM lancamentos
        WHERE usuario_id = ? AND finalidade = 'Aporte_Reserva'`,
      [usuarioId]
    );

    resposta.json({
      perfis,
      reserva:
        reservas.length > 0
          ? { ...reservas[0], custoEssencial: Number(reservas[0].custoEssencial) }
          : null,
      guardado: Number(somas[0].total),
    });
  } catch (erro) {
    console.error('Erro ao buscar a reserva:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar a reserva.' });
  }
});

// PUT /api/reserva -> cria ou atualiza os parâmetros (um registro por usuário)
rotasReserva.put('/', async (requisicao, resposta) => {
  const { erro, dados } = validarReserva(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  try {
    const [perfis] = await conexoesBanco.query(
      'SELECT meses_minimos FROM perfis_reserva WHERE id = ?',
      [dados.perfilId]
    );
    if (perfis.length === 0) {
      return resposta.status(400).json({ erro: 'Perfil de renda não encontrado.' });
    }

    // A meta da tela é a mínima do perfil: custo essencial x meses mínimos
    const mesesCobertura = perfis[0].meses_minimos;

    await conexoesBanco.query(
      `INSERT INTO reserva_emergencia
         (usuario_id, perfil_reserva_id, custo_essencial_mensal, meses_cobertura_desejada)
       VALUES (?, ?, ?, ?)
       ON CONFLICT (usuario_id) DO UPDATE SET
         perfil_reserva_id = EXCLUDED.perfil_reserva_id,
         custo_essencial_mensal = EXCLUDED.custo_essencial_mensal,
         meses_cobertura_desejada = EXCLUDED.meses_cobertura_desejada`,
      [requisicao.usuarioId, dados.perfilId, dados.custoEssencial, mesesCobertura]
    );

    resposta.json({
      perfilId: dados.perfilId,
      custoEssencial: dados.custoEssencial,
      mesesCobertura,
    });
  } catch (erroBanco) {
    console.error('Erro ao salvar a reserva:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível salvar os parâmetros da reserva.' });
  }
});

// POST /api/reserva/aportes -> registra um aporte na reserva (vira um lançamento)
rotasReserva.post('/aportes', async (requisicao, resposta) => {
  const { erro, dados } = validarAporte(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  const { codigo, corpo } = await registrarAporte({
    usuarioId: requisicao.usuarioId,
    metaId: null,
    dados,
    descricaoPadrao: 'Aporte na reserva de emergência',
  });
  resposta.status(codigo).json(corpo);
});