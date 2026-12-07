import { Router } from 'express';
import { conexoesBanco } from '../db.js';
import { calcularIntervalo, mesValido } from '../validacoes.js';

export const rotasResumo = Router();

// GET /api/resumo?periodo=2026-10
rotasResumo.get('/', async (requisicao, resposta) => {
  const periodo = String(requisicao.query.periodo ?? '');
  if (!mesValido(periodo)) {
    return resposta.status(400).json({ erro: 'Período inválido. Use AAAA-MM.' });
  }

  const [inicio, fim] = calcularIntervalo(periodo);
  const { usuarioId } = requisicao;

  try {
    // Entradas seguem a data em que foram registradas. Saídas consideram pagamentos reais.
    const [totais] = await conexoesBanco.query(
      `SELECT
         (SELECT COALESCE(SUM(l.valor), 0) FROM lancamentos l
           WHERE l.usuario_id = ? AND l.tipo = 'Entrada'
             AND l.data_movimentacao >= ? AND l.data_movimentacao < ?) AS entradas,
         (SELECT COALESCE(SUM(p.valor), 0) FROM pagamentos_lancamento p
           JOIN lancamentos l ON l.id = p.lancamento_id AND l.usuario_id = p.usuario_id
           WHERE p.usuario_id = ? AND l.usuario_id = ? AND l.tipo = 'Saida'
             AND p.data_pagamento >= ? AND p.data_pagamento < ?) AS saidas,
         (SELECT COALESCE(SUM(GREATEST(l.valor - COALESCE((
             SELECT SUM(p.valor) FROM pagamentos_lancamento p
              WHERE p.lancamento_id = l.id AND p.usuario_id = l.usuario_id
           ), 0), 0)), 0) FROM lancamentos l
           WHERE l.usuario_id = ? AND l.tipo = 'Saida'
             AND l.data_movimentacao >= ? AND l.data_movimentacao < ?) AS previstas`,
      [usuarioId, inicio, fim, usuarioId, usuarioId, inicio, fim, usuarioId, inicio, fim]
    );

    // Distribuição por categoria usa a data do pagamento, não o vencimento previsto.
    const [categorias] = await conexoesBanco.query(
      `SELECT c.nome AS categoria, g.nome AS grupo,
              COALESCE(SUM(p.valor), 0) AS total
         FROM categorias c
         JOIN grupos_financeiros g ON g.id = c.grupo_id
         LEFT JOIN lancamentos l
                ON l.categoria_id = c.id AND l.usuario_id = ? AND l.tipo = 'Saida'
         LEFT JOIN pagamentos_lancamento p
                ON p.lancamento_id = l.id AND p.usuario_id = l.usuario_id
               AND p.data_pagamento >= ? AND p.data_pagamento < ?
        WHERE c.tipo = 'Saida'
          AND (c.usuario_id IS NULL OR c.usuario_id = ?)
        GROUP BY c.id, c.nome, g.nome
        ORDER BY c.id`,
      [usuarioId, inicio, fim, usuarioId]
    );

    // Saldo bancário real: soma das contas e de suas movimentações já efetivadas.
    const [[saldoBancario]] = await conexoesBanco.query(
      `SELECT COALESCE(SUM(c.saldo_inicial + COALESCE(m.saldo_movimentado, 0)), 0) AS saldo
         FROM contas_bancarias c
         LEFT JOIN (
           SELECT conta_id, usuario_id,
             SUM(CASE
               WHEN tipo IN ('Entrada_Credito', 'Entrada_Lancamento', 'Ajuste_Entrada') THEN valor
               WHEN tipo IN ('Saida_Fatura', 'Saida_Lancamento', 'Ajuste_Saida') THEN -valor
               ELSE 0 END) AS saldo_movimentado
           FROM movimentacoes_conta
           WHERE usuario_id = ?
           GROUP BY conta_id, usuario_id
         ) m ON m.conta_id = c.id AND m.usuario_id = c.usuario_id
        WHERE c.usuario_id = ? AND c.ativa = TRUE`,
      [usuarioId, usuarioId]
    );

    // Compromissos ainda não pagos em cartões, incluindo parcelas futuras.
    // Assinaturas muito distantes não entram até se aproximarem do próximo vencimento.
    const [[credito]] = await conexoesBanco.query(
      `SELECT COALESCE(SUM(GREATEST(COALESCE(itens.total, 0) - COALESCE(pagos.total, 0), 0)), 0) AS comprometido
         FROM faturas_cartao f
         LEFT JOIN (
           SELECT i.fatura_id, i.usuario_id, SUM(i.valor) AS total
             FROM itens_fatura_cartao i
             JOIN faturas_cartao f2 ON f2.id = i.fatura_id AND f2.usuario_id = i.usuario_id
            WHERE i.tipo_item <> 'Assinatura'
               OR f2.data_vencimento <= (CURRENT_DATE + INTERVAL '1 month')
            GROUP BY i.fatura_id, i.usuario_id
         ) itens ON itens.fatura_id = f.id AND itens.usuario_id = f.usuario_id
         LEFT JOIN (
           SELECT fatura_id, usuario_id, SUM(valor) AS total
             FROM pagamentos_fatura
            GROUP BY fatura_id, usuario_id
         ) pagos ON pagos.fatura_id = f.id AND pagos.usuario_id = f.usuario_id
        WHERE f.usuario_id = ? AND f.status <> 'Paga'`,
      [usuarioId]
    );

    const saldoContas = Number(saldoBancario.saldo);
    const creditoComprometido = Number(credito.comprometido);

    resposta.json({
      periodo,
      entradas: Number(totais[0].entradas),
      saidas: Number(totais[0].saidas),
      despesasPrevistas: Number(totais[0].previstas),
      saldoContas,
      creditoComprometido,
      saldoDisponivel: saldoContas - creditoComprometido,
      categorias: categorias.map((linha) => ({ ...linha, total: Number(linha.total) })),
    });
  } catch (erro) {
    console.error('Erro ao montar o resumo:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar o resumo.' });
  }
});
