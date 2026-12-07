import { Router } from 'express';
import { conexoesBanco } from '../db.js';
import { validarDivida, validarPagamentoDivida } from '../validacoes.js';

export const rotasDividas = Router();

const NOME_DA_CATEGORIA = 'Dívidas e parcelas';

// Dívidas ativas com o saldo atual (saldo inicial + juros - pagamentos), vindo da view do banco
async function buscarDividas(usuarioId, dividaId = null, conexao = conexoesBanco) {
  const filtroDivida = dividaId ? ' AND d.id = ?' : '';
  const parametros = dividaId ? [usuarioId, dividaId] : [usuarioId];

  const [linhas] = await conexao.query(
    `SELECT d.id,
            d.credor,
            d.saldo_inicial AS "saldoInicial",
            v.saldo_atual AS "saldoAtual",
            d.taxa_juros_mensal * 100 AS "taxaPercentual",
            d.parcela_minima AS "parcelaMinima",
            d.dia_vencimento AS "diaVencimento"
       FROM dividas d
       JOIN vw_saldo_atual_dividas v
         ON v.divida_id = d.id AND v.usuario_id = d.usuario_id
      WHERE d.usuario_id = ? AND d.status = 'Ativa'${filtroDivida}
      ORDER BY d.id`,
    parametros
  );
  return linhas.map((linha) => ({
    ...linha,
    saldoInicial: Number(linha.saldoInicial),
    saldoAtual: Number(linha.saldoAtual),
    taxaPercentual: Number(Number(linha.taxaPercentual).toFixed(2)),
    parcelaMinima: Number(linha.parcelaMinima),
  }));
}

const lerId = (requisicao) => {
  const id = Number(requisicao.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /api/dividas
rotasDividas.get('/', async (requisicao, resposta) => {
  try {
    resposta.json(await buscarDividas(requisicao.usuarioId));
  } catch (erro) {
    console.error('Erro ao listar dívidas:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar as dívidas.' });
  }
});

// POST /api/dividas  { credor, saldo, taxaPercentual, parcelaMinima, diaVencimento }
rotasDividas.post('/', async (requisicao, resposta) => {
  const { erro, dados } = validarDivida(requisicao.body, true);
  if (erro) return resposta.status(400).json({ erro });

  try {
    const [resultado] = await conexoesBanco.query(
      `INSERT INTO dividas
         (usuario_id, credor, saldo_inicial, taxa_juros_mensal, parcela_minima, dia_vencimento)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [requisicao.usuarioId, dados.credor, dados.saldo, dados.taxaDecimal, dados.parcelaMinima, dados.diaVencimento]
    );
    const [divida] = await buscarDividas(requisicao.usuarioId, resultado.insertId);
    resposta.status(201).json(divida);
  } catch (erroBanco) {
    console.error('Erro ao criar dívida:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível salvar a dívida.' });
  }
});

// PUT /api/dividas/:id  (o saldo não muda aqui: ele só diminui com pagamentos)
rotasDividas.put('/:id', async (requisicao, resposta) => {
  const id = lerId(requisicao);
  if (!id) return resposta.status(400).json({ erro: 'Dívida inválida.' });

  const { erro, dados } = validarDivida(requisicao.body, false);
  if (erro) return resposta.status(400).json({ erro });

  try {
    const { usuarioId } = requisicao;
    if ((await buscarDividas(usuarioId, id)).length === 0) {
      return resposta.status(404).json({ erro: 'Dívida não encontrada.' });
    }

    await conexoesBanco.query(
      `UPDATE dividas
          SET credor = ?, taxa_juros_mensal = ?, parcela_minima = ?, dia_vencimento = ?
        WHERE id = ? AND usuario_id = ? AND status = 'Ativa'`,
      [dados.credor, dados.taxaDecimal, dados.parcelaMinima, dados.diaVencimento, id, usuarioId]
    );
    const [divida] = await buscarDividas(usuarioId, id);
    resposta.json(divida);
  } catch (erroBanco) {
    console.error('Erro ao editar dívida:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível salvar a dívida.' });
  }
});

// DELETE /api/dividas/:id -> não apaga: marca como Renegociada (o histórico de pagamentos continua)
rotasDividas.delete('/:id', async (requisicao, resposta) => {
  const id = lerId(requisicao);
  if (!id) return resposta.status(400).json({ erro: 'Dívida inválida.' });

  try {
    const { usuarioId } = requisicao;
    if ((await buscarDividas(usuarioId, id)).length === 0) {
      return resposta.status(404).json({ erro: 'Dívida não encontrada.' });
    }
    await conexoesBanco.query(
      `UPDATE dividas SET status = 'Renegociada' WHERE id = ? AND usuario_id = ? AND status = 'Ativa'`,
      [id, usuarioId]
    );
    resposta.json({ ok: true });
  } catch (erroBanco) {
    console.error('Erro ao remover dívida:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível remover a dívida.' });
  }
});

// POST /api/dividas/:id/pagamentos  { chaveRequisicao, data, valorTotal, valorJuros, descricao }
// Toda a operacao ocorre em uma unica transacao PostgreSQL. A procedure
// nao contem COMMIT interno; o status da divida e gravado atomicamente.
rotasDividas.post('/:id/pagamentos', async (requisicao, resposta) => {
  const id = lerId(requisicao);
  if (!id) return resposta.status(400).json({ erro: 'Dívida inválida.' });

  const { erro, dados } = validarPagamentoDivida(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  const { usuarioId } = requisicao;
  let conexao;
  try {
    conexao = await conexoesBanco.getConnection();
    await conexao.beginTransaction();

    const [divida] = await buscarDividas(usuarioId, id, conexao);
    if (!divida) {
      await conexao.rollback();
      return resposta.status(404).json({ erro: 'Dívida não encontrada.' });
    }

    const [existentes] = await conexao.query(
      'SELECT id, divida_id FROM lancamentos WHERE usuario_id = ? AND chave_requisicao = ?',
      [usuarioId, dados.chaveRequisicao]
    );
    if (existentes.length) {
      await conexao.rollback();
      if (Number(existentes[0].divida_id) !== id) {
        return resposta.status(409).json({ erro: 'A chave de requisição foi utilizada em outra dívida.' });
      }
      return resposta.status(200).json({ id: existentes[0].id, saldoAtual: divida.saldoAtual, quitada: false });
    }

    const [categorias] = await conexao.query(
      `SELECT id
         FROM categorias
        WHERE nome = ? AND tipo = 'Saida' AND (usuario_id IS NULL OR usuario_id = ?)
        ORDER BY usuario_id IS NULL LIMIT 1`,
      [NOME_DA_CATEGORIA, usuarioId]
    );
    if (!categorias.length) {
      await conexao.rollback();
      return resposta.status(500).json({ erro: 'A categoria "Dívidas e parcelas" não foi encontrada. Execute a carga inicial de categorias.' });
    }

    await conexao.query('CALL sp_registrar_pagamento_divida(?, ?, ?, ?, ?, ?, ?, ?)', [
      usuarioId,
      id,
      categorias[0].id,
      dados.data,
      dados.valorTotal,
      dados.valorJuros,
      dados.descricao || `Pagamento - ${divida.credor}`.slice(0, 150),
      dados.chaveRequisicao,
    ]);

    const [atual] = await buscarDividas(usuarioId, id, conexao);
    const saldoAtual = atual ? atual.saldoAtual : 0;
    const quitada = Math.round(saldoAtual * 100) <= 0;
    if (quitada) {
      await conexao.query(
        "UPDATE dividas SET status = 'Paga' WHERE id = ? AND usuario_id = ? AND status = 'Ativa'",
        [id, usuarioId]
      );
    }
    await conexao.commit();
    resposta.status(201).json({ saldoAtual, quitada });
  } catch (erroBanco) {
    if (conexao) await conexao.rollback().catch(() => {});
    if (erroBanco.code === '23505') {
      // Duas requisicoes concorrentes com a mesma chave: a restricao UNIQUE
      // garante idempotencia, mesmo se ambas passaram pela verificacao inicial.
      const [existentes] = await conexoesBanco.query(
        'SELECT id, divida_id FROM lancamentos WHERE usuario_id = ? AND chave_requisicao = ?',
        [usuarioId, dados.chaveRequisicao]
      );
      if (existentes.length && Number(existentes[0].divida_id) === id) {
        const [divida] = await buscarDividas(usuarioId, id);
        return resposta.status(200).json({ id: existentes[0].id, saldoAtual: divida?.saldoAtual ?? 0, quitada: !divida });
      }
      return resposta.status(409).json({ erro: 'A chave de requisição já foi utilizada.' });
    }
    if (erroBanco.code === 'P0001') {
      return resposta.status(400).json({ erro: erroBanco.message });
    }
    console.error('Erro ao registrar pagamento:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível registrar o pagamento.' });
  } finally {
    if (conexao) conexao.release();
  }
});
