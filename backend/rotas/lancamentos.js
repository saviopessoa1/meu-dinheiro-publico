import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { conexoesBanco } from '../db.js';
import { gerarOcorrencias } from '../recorrencias.js';
import { calcularIntervalo, validarLancamento } from '../validacoes.js';

function dataAtualBrasil() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bahia', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const valores = Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
  return `${valores.year}-${valores.month}-${valores.day}`;
}


export const rotasLancamentos = Router();

function dataVencimentoDaFatura(dataCompra, diaFechamento, diaVencimento) {
  const [ano, mes, dia] = dataCompra.split('-').map(Number);
  const ultimoDiaMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const fechamento = new Date(Date.UTC(ano, mes - 1, Math.min(diaFechamento, ultimoDiaMes)));
  const compra = new Date(Date.UTC(ano, mes - 1, dia));
  const deslocamento = compra <= fechamento ? 1 : 2;
  const base = new Date(Date.UTC(ano, mes - 1 + deslocamento, 1));
  const ultimoDia = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate();
  return `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(diaVencimento, ultimoDia)).padStart(2, '0')}`;
}

async function obterFaturaDaCompra(conexao, usuarioId, cartao, dataCompra) {
  const vencimento = dataVencimentoDaFatura(dataCompra, cartao.dia_fechamento, cartao.dia_vencimento);
  const [faturas] = await conexao.query(`SELECT id, status, TO_CHAR(data_fechamento, 'YYYY-MM-DD') AS data_fechamento FROM faturas_cartao WHERE cartao_id = ? AND usuario_id = ? AND data_vencimento = ? FOR UPDATE`, [cartao.id, usuarioId, vencimento]);
  if (faturas.length) {
    if (faturas[0].status !== 'Aberta' || String(faturas[0].data_fechamento).slice(0, 10) < dataAtualBrasil()) throw new Error('A compra pertence a uma fatura já fechada.');
    return faturas[0].id;
  }
  const [ano, mes, dia] = vencimento.split('-').map(Number);
  const fechamentoMes = new Date(Date.UTC(ano, mes - 2, 1));
  const ultimoDia = new Date(Date.UTC(fechamentoMes.getUTCFullYear(), fechamentoMes.getUTCMonth() + 1, 0)).getUTCDate();
  const dataFechamento = `${fechamentoMes.getUTCFullYear()}-${String(fechamentoMes.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(cartao.dia_fechamento, ultimoDia)).padStart(2, '0')}`;
  if (dataFechamento < dataAtualBrasil()) throw new Error('A compra pertence a uma fatura já fechada.');
  const [resultado] = await conexao.query("INSERT INTO faturas_cartao (cartao_id, usuario_id, data_vencimento, data_fechamento, status) VALUES (?, ?, ?, ?, 'Aberta')", [cartao.id, usuarioId, vencimento, dataFechamento]);
  return resultado.insertId;
}


function validarEstruturaDetalhada(splits, tags) {
  if (!Array.isArray(splits) || !Array.isArray(tags)) return 'Splits e tags devem ser listas.';
  if (splits.length > 30) return 'Um lançamento pode ter até 30 divisões.';
  if (tags.length > 20 || tags.some((id) => !Number.isSafeInteger(Number(id)) || Number(id) <= 0)) return 'Lista de tags inválida.';
  for (const item of splits) {
    const valor = Number(item?.valor);
    if (!String(item?.categoria ?? '').trim() || !String(item?.descricao ?? '').trim() ||
        String(item?.descricao ?? '').trim().length > 150 || String(item?.subcategoria ?? '').length > 50 ||
        !Number.isFinite(valor) || valor <= 0 || Math.abs(valor * 100 - Math.round(valor * 100)) > 0.000001) {
      return 'Confira categoria, descrição, subcategoria e valor de cada divisão.';
    }
  }
  return null;
}

async function resolverCategorias(conexao, nomes, usuarioId, tipo) {
  const resultado = new Map();
  for (const nome of [...new Set(nomes)]) {
    const [linhas] = await conexao.query(
      `SELECT id, tipo FROM categorias
        WHERE nome = ? AND (usuario_id IS NULL OR usuario_id = ?)
        ORDER BY usuario_id IS NULL LIMIT 1`, [nome, usuarioId]
    );
    if (!linhas.length || linhas[0].tipo !== tipo) throw new Error(`Categoria inválida para divisão: ${nome}.`);
    resultado.set(nome, linhas[0].id);
  }
  return resultado;
}

async function salvarDetalhesEtags(conexao, lancamentoId, usuarioId, splits, tags, valorTotal, tipo) {
  const erro = validarEstruturaDetalhada(splits, tags);
  if (erro) throw new Error(erro);
  if (splits.length) {
    const soma = Math.round(splits.reduce((total, item) => total + Math.round(Number(item.valor) * 100), 0));
    if (soma !== Math.round(Number(valorTotal) * 100)) throw new Error('A soma das divisões precisa ser igual ao valor total do lançamento.');
    const categorias = await resolverCategorias(conexao, splits.map((item) => String(item.categoria).trim()), usuarioId, tipo);
    for (const item of splits) {
      await conexao.query(
        `INSERT INTO lancamentos_detalhes (lancamento_id, usuario_id, categoria_id, subcategoria, descricao, valor)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [lancamentoId, usuarioId, categorias.get(String(item.categoria).trim()), String(item.subcategoria ?? '').trim() || null, String(item.descricao).trim(), Number(item.valor)]
      );
    }
  }
  if (tags.length) {
    const ids = [...new Set(tags.map(Number))];
    const [validas] = await conexao.query(
      `SELECT id FROM tags WHERE usuario_id = ? AND id IN (${ids.map(() => '?').join(',')})`,
      [usuarioId, ...ids]
    );
    if (validas.length !== ids.length) throw new Error('Uma ou mais tags não existem ou não pertencem ao usuário.');
    for (const tagId of ids) {
      await conexao.query('INSERT INTO lancamentos_tags (lancamento_id, tag_id, usuario_id) VALUES (?, ?, ?)', [lancamentoId, tagId, usuarioId]);
    }
  }
}

// Tags disponíveis pertencem exclusivamente ao usuário autenticado.
rotasLancamentos.get('/tags', async (requisicao, resposta) => {
  try {
    const [linhas] = await conexoesBanco.query('SELECT id, nome, cor FROM tags WHERE usuario_id = ? ORDER BY nome', [requisicao.usuarioId]);
    resposta.json(linhas);
  } catch (erro) {
    console.error('Erro ao listar tags:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar as tags.' });
  }
});

rotasLancamentos.post('/tags', async (requisicao, resposta) => {
  const nome = String(requisicao.body?.nome ?? '').trim();
  const cor = String(requisicao.body?.cor ?? '#2563EB');
  if (!nome || nome.length > 50 || !/^#[0-9A-Fa-f]{6}$/.test(cor)) return resposta.status(400).json({ erro: 'Informe nome (até 50 caracteres) e cor hexadecimal válida.' });
  try {
    const [resultado] = await conexoesBanco.query('INSERT INTO tags (usuario_id, nome, cor) VALUES (?, ?, ?)', [requisicao.usuarioId, nome, cor]);
    resposta.status(201).json({ id: resultado.insertId, nome, cor });
  } catch (erro) {
    if (erro.code === '23505') return resposta.status(409).json({ erro: 'Você já possui uma tag com esse nome.' });
    console.error('Erro ao criar tag:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível criar a tag.' });
  }
});

// Colunas devolvidas ao frontend (data como texto AAAA-MM-DD, evitando problema de fuso horário)
const COLUNAS = `
  id,
  TO_CHAR(data_movimentacao, 'YYYY-MM-DD') AS data,
  descricao,
  categoria_nome_historico AS categoria,
  grupo_nome_historico AS grupo,
  tipo,
  valor,
  valor_pago AS "valorPago",
  status_baixa AS "statusBaixa",
  forma_pagamento AS "formaPagamento",
  meio_pagamento AS "meioPagamento",
  parcela_numero AS "parcelaNumero",
  parcela_total AS "parcelaTotal",
  COALESCE((SELECT SUM(p.valor) FROM pagamentos_lancamento p WHERE p.lancamento_id = lancamentos.id AND p.usuario_id = lancamentos.usuario_id), 0) AS "totalPago",
  EXISTS(SELECT 1 FROM lancamentos_detalhes d WHERE d.lancamento_id = lancamentos.id AND d.usuario_id = lancamentos.usuario_id) AS "possuiDetalhes",
  (SELECT COUNT(*) FROM lancamentos_tags lt WHERE lt.lancamento_id = lancamentos.id AND lt.usuario_id = lancamentos.usuario_id) AS "quantidadeTags",
  COALESCE((
    SELECT json_agg(
      json_build_object('id', t.id, 'nome', t.nome, 'cor', t.cor)
      ORDER BY t.nome, t.id
    )
    FROM lancamentos_tags lt
    JOIN tags t ON t.id = lt.tag_id AND t.usuario_id = lt.usuario_id
    WHERE lt.lancamento_id = lancamentos.id
      AND lt.usuario_id = lancamentos.usuario_id
  ), '[]'::json) AS tags,
  EXISTS(SELECT 1 FROM itens_fatura_cartao i WHERE i.lancamento_id = lancamentos.id AND i.usuario_id = lancamentos.usuario_id) AS "vinculadoFatura",
  NOT EXISTS(SELECT 1 FROM itens_fatura_cartao i WHERE i.lancamento_id = lancamentos.id AND i.usuario_id = lancamentos.usuario_id) AS "podePagarManual",
  (forma_pagamento = 'Unico' AND finalidade IN ('Despesa_Comum', 'Receita')
    AND NOT EXISTS (SELECT 1 FROM itens_fatura_cartao i WHERE i.lancamento_id = lancamentos.id AND i.usuario_id = lancamentos.usuario_id)) AS "podeEditar",
  (finalidade IN ('Despesa_Comum', 'Receita')
    AND NOT EXISTS (SELECT 1 FROM itens_fatura_cartao i WHERE i.lancamento_id = lancamentos.id AND i.usuario_id = lancamentos.usuario_id)
    AND NOT EXISTS (
      SELECT 1 FROM pagamentos_lancamento p
       WHERE p.lancamento_id = lancamentos.id AND p.usuario_id = lancamentos.usuario_id
    )) AS "podeExcluir",
  CASE
    WHEN finalidade NOT IN ('Despesa_Comum', 'Receita')
      THEN 'Lançamentos vinculados à reserva, metas ou dívidas são protegidos.'
    WHEN EXISTS (
      SELECT 1 FROM pagamentos_lancamento p
       WHERE p.lancamento_id = lancamentos.id AND p.usuario_id = lancamentos.usuario_id
    )
      THEN 'Não é possível excluir um lançamento com pagamentos registrados.'
    WHEN EXISTS (SELECT 1 FROM itens_fatura_cartao i WHERE i.lancamento_id = lancamentos.id AND i.usuario_id = lancamentos.usuario_id)
      THEN 'Este lançamento está vinculado a uma fatura de cartão.'
    ELSE NULL
  END AS "motivoExclusao"`;

const paraFrontend = (linha) => ({
  ...linha,
  valor: Number(linha.valor),
  totalPago: Number(linha.totalPago ?? 0),
  valorPago: Number(linha.valorPago ?? linha.totalPago ?? 0),
  valorPendente: Math.max(0, Number(linha.valor) - Number(linha.totalPago ?? 0)),
  possuiDetalhes: Boolean(linha.possuiDetalhes),
  quantidadeTags: Number(linha.quantidadeTags ?? 0),
  tags: Array.isArray(linha.tags) ? linha.tags : [],
  podeEditar: Boolean(linha.podeEditar),
  podeExcluir: Boolean(linha.podeExcluir),
  vinculadoFatura: Boolean(linha.vinculadoFatura),
  podePagarManual: Boolean(linha.podePagarManual),
});

// A tela não escolhe a finalidade; ela é deduzida pela categoria e pelo tipo
function descobrirFinalidade(tipo, categoria) {
  if (tipo === 'Entrada') return 'Receita';
  if (categoria === 'Reserva e metas') return 'Aporte_Reserva';
  return 'Despesa_Comum';
}

// GET /api/lancamentos?periodo=2026-10  (ou periodo=ano-2026)
rotasLancamentos.get('/', async (requisicao, resposta) => {
  const intervalo = calcularIntervalo(String(requisicao.query.periodo ?? ''));
  if (!intervalo) {
    return resposta.status(400).json({ erro: 'Período inválido. Use AAAA-MM ou ano-AAAA.' });
  }

  try {
    const [linhas] = await conexoesBanco.query(
      `SELECT ${COLUNAS}
         FROM lancamentos
        WHERE usuario_id = ?
          AND data_movimentacao >= ?
          AND data_movimentacao < ?
        ORDER BY data_movimentacao DESC, id DESC`,
      [requisicao.usuarioId, intervalo[0], intervalo[1]]
    );
    resposta.json(linhas.map(paraFrontend));
  } catch (erro) {
    console.error('Erro ao listar lançamentos:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar os lançamentos.' });
  }
});

// GET /api/lancamentos/:id/detalhes - divisões internas do lançamento.
rotasLancamentos.get('/:id/detalhes', async (requisicao, resposta) => {
  const lancamentoId = Number(requisicao.params.id);
  if (!Number.isSafeInteger(lancamentoId) || lancamentoId <= 0) return resposta.status(400).json({ erro: 'Lançamento inválido.' });
  try {
    const [linhas] = await conexoesBanco.query(
      `SELECT d.id, d.descricao, c.nome AS categoria, d.subcategoria, d.valor
         FROM lancamentos_detalhes d
         JOIN lancamentos l ON l.id = d.lancamento_id AND l.usuario_id = d.usuario_id
         JOIN categorias c ON c.id = d.categoria_id
        WHERE d.lancamento_id = ? AND d.usuario_id = ? ORDER BY d.id`,
      [lancamentoId, requisicao.usuarioId]
    );
    resposta.json(linhas.map((linha) => ({ ...linha, valor: Number(linha.valor) })));
  } catch (erro) {
    console.error('Erro ao listar divisões:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar as divisões do lançamento.' });
  }
});

// GET /api/lancamentos/:id/pagamentos - historico de pagamentos do lancamento
rotasLancamentos.get('/:id/pagamentos', async (requisicao, resposta) => {
  const lancamentoId = Number(requisicao.params.id);
  if (!Number.isSafeInteger(lancamentoId) || lancamentoId <= 0) {
    return resposta.status(400).json({ erro: 'Lançamento inválido.' });
  }
  try {
    const [linhas] = await conexoesBanco.query(
      `SELECT p.id, TO_CHAR(p.data_pagamento, 'YYYY-MM-DD') AS data,
              p.valor, p.meio_pagamento AS "meioPagamento", p.chave_requisicao AS "chaveRequisicao"
         FROM pagamentos_lancamento p
         JOIN lancamentos l ON l.id = p.lancamento_id AND l.usuario_id = p.usuario_id
        WHERE p.lancamento_id = ? AND p.usuario_id = ?
        ORDER BY p.data_pagamento DESC, p.id DESC`,
      [lancamentoId, requisicao.usuarioId]
    );
    resposta.json(linhas.map((linha) => ({ ...linha, valor: Number(linha.valor) })));
  } catch (erro) {
    console.error('Erro ao listar pagamentos:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar os pagamentos.' });
  }
});

// GET /api/lancamentos/:id/edicao - carrega os dados editáveis, divisões e tags.
rotasLancamentos.get('/:id/edicao', async (requisicao, resposta) => {
  const id = Number(requisicao.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return resposta.status(400).json({ erro: 'Lançamento inválido.' });

  try {
    const [linhas] = await conexoesBanco.query(
      `SELECT ${COLUNAS}, finalidade
         FROM lancamentos
        WHERE id = ? AND usuario_id = ?`,
      [id, requisicao.usuarioId]
    );
    if (!linhas.length) return resposta.status(404).json({ erro: 'Lançamento não encontrado.' });
    const lancamento = paraFrontend(linhas[0]);
    if (!lancamento.podeEditar) {
      return resposta.status(400).json({ erro: 'Este lançamento não pode ser editado. Séries, aportes e pagamentos de dívidas possuem regras próprias.' });
    }

    const [divisoes] = await conexoesBanco.query(
      `SELECT d.descricao, c.nome AS categoria, d.subcategoria, d.valor
         FROM lancamentos_detalhes d
         JOIN categorias c ON c.id = d.categoria_id
        WHERE d.lancamento_id = ? AND d.usuario_id = ?
        ORDER BY d.id`,
      [id, requisicao.usuarioId]
    );
    const [tags] = await conexoesBanco.query(
      'SELECT tag_id AS id FROM lancamentos_tags WHERE lancamento_id = ? AND usuario_id = ?',
      [id, requisicao.usuarioId]
    );

    resposta.json({
      lancamento,
      splits: divisoes.map((item) => ({ ...item, valor: Number(item.valor) })),
      tags: tags.map((item) => Number(item.id)),
    });
  } catch (erro) {
    console.error('Erro ao carregar lançamento para edição:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar os dados para edição.' });
  }
});

// POST /api/lancamentos/:id/pagamentos - registra pagamento total ou parcial.
// O bloqueio da linha impede dois pagamentos simultaneos de ultrapassarem o valor devido.
rotasLancamentos.post('/:id/pagamentos', async (requisicao, resposta) => {
  const lancamentoId = Number(requisicao.params.id);
  const valor = Number(requisicao.body?.valor);
  const dataPagamento = String(requisicao.body?.dataPagamento ?? '');
  const chaveRequisicao = String(requisicao.body?.chaveRequisicao ?? '');
  const meioPagamento = String(requisicao.body?.meioPagamento ?? '');
  const contaId = Number(requisicao.body?.contaId);
  const meiosAceitos = ['Pix', 'Dinheiro', 'Cartao_Debito', 'Transferencia', 'Boleto'];
  const [ano, mes, dia] = dataPagamento.split('-').map(Number);
  const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(dataPagamento) &&
    Number.isInteger(ano) && Number.isInteger(mes) && Number.isInteger(dia) &&
    new Date(Date.UTC(ano, mes - 1, dia)).toISOString().slice(0, 10) === dataPagamento;
  const valorComDuasCasas = Math.abs(valor * 100 - Math.round(valor * 100)) < 0.000001;
  if (!Number.isSafeInteger(lancamentoId) || lancamentoId <= 0 || !Number.isFinite(valor) || valor <= 0 ||
      !valorComDuasCasas || !dataValida || !Number.isSafeInteger(contaId) || contaId <= 0 || !/^[a-fA-F0-9]{32,64}$/.test(chaveRequisicao) || !meiosAceitos.includes(meioPagamento)) {
    return resposta.status(400).json({ erro: 'Informe valor, data e chave de requisição válidos.' });
  }

  let conexao;
  try {
    conexao = await conexoesBanco.getConnection();
    await conexao.beginTransaction();

    const [lancamentos] = await conexao.query(
      `SELECT id, valor, tipo, EXISTS(SELECT 1 FROM itens_fatura_cartao i WHERE i.lancamento_id = lancamentos.id AND i.usuario_id = lancamentos.usuario_id) AS vinculado_fatura FROM lancamentos
        WHERE id = ? AND usuario_id = ? FOR UPDATE`,
      [lancamentoId, requisicao.usuarioId]
    );
    if (lancamentos.length === 0) {
      await conexao.rollback();
      return resposta.status(404).json({ erro: 'Lançamento não encontrado.' });
    }
    if (lancamentos[0].vinculado_fatura) {
      await conexao.rollback();
      return resposta.status(400).json({ erro: 'Este lançamento será baixado automaticamente quando a fatura do cartão for paga.' });
    }
    if (lancamentos[0].tipo !== 'Saida') {
      await conexao.rollback();
      return resposta.status(400).json({ erro: 'Só é possível registrar pagamento para uma saída.' });
    }

    const [contas] = await conexao.query('SELECT id, saldo_inicial FROM contas_bancarias WHERE id = ? AND usuario_id = ? AND ativa = TRUE FOR UPDATE', [contaId, requisicao.usuarioId]);
    if (!contas.length) { await conexao.rollback(); return resposta.status(400).json({ erro: 'Conta bancária não encontrada ou inativa.' }); }
    const [duplicados] = await conexao.query(
      `SELECT id, lancamento_id, TO_CHAR(data_pagamento, 'YYYY-MM-DD') AS data, valor, meio_pagamento AS "meioPagamento"
         FROM pagamentos_lancamento WHERE usuario_id = ? AND chave_requisicao = ?`,
      [requisicao.usuarioId, chaveRequisicao]
    );
    if (duplicados.length > 0) {
      await conexao.commit();
      if (Number(duplicados[0].lancamento_id) !== lancamentoId) {
        return resposta.status(409).json({ erro: 'A chave de requisição já foi usada em outro pagamento.' });
      }
      return resposta.status(200).json({ ...duplicados[0], valor: Number(duplicados[0].valor), repetido: true });
    }

    const [movimentosConta] = await conexao.query(`SELECT COALESCE(SUM(CASE WHEN tipo IN ('Entrada_Credito', 'Entrada_Lancamento', 'Ajuste_Entrada') THEN valor WHEN tipo IN ('Saida_Fatura', 'Saida_Lancamento', 'Ajuste_Saida') THEN -valor ELSE 0 END), 0) AS saldo_movimentado FROM movimentacoes_conta WHERE conta_id = ? AND usuario_id = ?`, [contaId, requisicao.usuarioId]);
    if (Number(contas[0].saldo_inicial) + Number(movimentosConta[0].saldo_movimentado) + 0.001 < valor) { await conexao.rollback(); return resposta.status(400).json({ erro: 'A conta selecionada não possui saldo suficiente.' }); }

    const [totais] = await conexao.query(
      `SELECT COALESCE(SUM(valor), 0) AS "totalPago"
         FROM pagamentos_lancamento WHERE lancamento_id = ? AND usuario_id = ?`,
      [lancamentoId, requisicao.usuarioId]
    );
    const pendente = Number(lancamentos[0].valor) - Number(totais[0].totalPago);
    if (valor > pendente + 0.000001) {
      await conexao.rollback();
      return resposta.status(400).json({ erro: `O pagamento excede o valor pendente de R$ ${pendente.toFixed(2).replace('.', ',')}.` });
    }

    const [resultado] = await conexao.query(
      `INSERT INTO pagamentos_lancamento
         (lancamento_id, usuario_id, conta_id, chave_requisicao, data_pagamento, valor, meio_pagamento)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [lancamentoId, requisicao.usuarioId, contaId, chaveRequisicao, dataPagamento, valor, meioPagamento]
    );
    await conexao.query(`INSERT INTO movimentacoes_conta (usuario_id, conta_id, pagamento_lancamento_id, tipo, descricao, valor, data_movimentacao)
      VALUES (?, ?, ?, 'Saida_Lancamento', 'Pagamento de lançamento', ?, ?)`, [requisicao.usuarioId, contaId, resultado.insertId, valor, dataPagamento]);
    const [pagosAtualizados] = await conexao.query(
      'SELECT COALESCE(SUM(valor), 0) AS total FROM pagamentos_lancamento WHERE lancamento_id = ? AND usuario_id = ?',
      [lancamentoId, requisicao.usuarioId]
    );
    const totalPagoAtualizado = Number(pagosAtualizados[0].total);
    await conexao.query(
      `UPDATE lancamentos SET valor_pago = ?, status_baixa = ? WHERE id = ? AND usuario_id = ?`,
      [totalPagoAtualizado, totalPagoAtualizado >= Number(lancamentos[0].valor) - 0.000001 ? 'Pago' : 'Parcial', lancamentoId, requisicao.usuarioId]
    );
    await conexao.commit();
    resposta.status(201).json({ id: resultado.insertId, data: dataPagamento, valor });
  } catch (erro) {
    if (conexao) await conexao.rollback().catch(() => {});
    if (erro.code === '23505') {
      return resposta.status(200).json({ repetido: true });
    }
    console.error('Erro ao registrar pagamento:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível registrar o pagamento.' });
  } finally {
    if (conexao) conexao.release();
  }
});

// GET /api/lancamentos/periodos  -> ["2026-10", "2026-09", ...]
rotasLancamentos.get('/periodos', async (requisicao, resposta) => {
  try {
    const [linhas] = await conexoesBanco.query(
      `SELECT chave FROM (
         SELECT TO_CHAR(data_movimentacao, 'YYYY-MM') AS chave
           FROM lancamentos WHERE usuario_id = ?
         UNION
         SELECT TO_CHAR(data_pagamento, 'YYYY-MM') AS chave
           FROM pagamentos_lancamento WHERE usuario_id = ?
       ) periodos
       ORDER BY chave DESC`,
      [requisicao.usuarioId, requisicao.usuarioId]
    );
    resposta.json(linhas.map((linha) => linha.chave));
  } catch (erro) {
    console.error('Erro ao listar períodos:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível carregar os meses.' });
  }
});

// POST /api/lancamentos
// Único cria 1 lançamento; Parcelado cria N (um por mês); Fixo repete o valor por N meses.
// Tudo é salvo numa transação: ou entram todos os lançamentos, ou nenhum.
rotasLancamentos.post('/', async (requisicao, resposta) => {
  const { erro, dados } = validarLancamento(requisicao.body);
  if (erro) return resposta.status(400).json({ erro });

  const { usuarioId } = requisicao;
  const cartaoId = Number(requisicao.body?.cartaoId);
  const contaId = Number(requisicao.body?.contaId);
  const precisaConta = dados.formaPagamento === 'Unico' && (dados.tipo === 'Entrada' || dados.jaPago);
  if (precisaConta && (!Number.isSafeInteger(contaId) || contaId <= 0)) return resposta.status(400).json({ erro: 'Selecione a conta bancária que recebeu ou pagou o lançamento.' });
  if (dados.meioPagamento === 'Pix_Credito') return resposta.status(400).json({ erro: 'Registre Pix no crédito pela tela Contas e cartões, pois essa operação precisa indicar a conta que recebeu o dinheiro.' });
  if (dados.meioPagamento === 'Cartao_Credito' && (!Number.isSafeInteger(cartaoId) || cartaoId <= 0)) return resposta.status(400).json({ erro: 'Selecione o cartão de crédito utilizado.' });
  const splits = requisicao.body?.splits ?? [];
  const tags = requisicao.body?.tags ?? [];
  const erroDetalhes = validarEstruturaDetalhada(splits, tags);
  if (erroDetalhes) return resposta.status(400).json({ erro: erroDetalhes });
  if (dados.formaPagamento !== 'Unico' && splits.length) return resposta.status(400).json({ erro: 'Divisões detalhadas só podem ser usadas em lançamentos únicos nesta versão.' });
  const ocorrencias = gerarOcorrencias(dados);
  const ehSerie = dados.formaPagamento !== 'Unico';
  // Código que liga as linhas da mesma compra parcelada ou da mesma conta fixa
  const serieCodigo = ehSerie ? (dados.chaveRequisicao ?? randomBytes(16).toString('hex')) : null;
  // Cada linha precisa de uma chave própria (a do banco é única): chave-1, chave-2...
  const chaveDaLinha = (indice) => {
    if (!dados.chaveRequisicao) return null;
    if (!ehSerie) return dados.chaveRequisicao;

    // Mantém a chave dentro dos 64 caracteres aceitos pelo banco, inclusive para séries.
    return createHash('sha256')
      .update(`${dados.chaveRequisicao}:${indice + 1}`)
      .digest('hex');
  };

  let conexao;
  try {
    // Categoria própria do usuário tem prioridade sobre a global de mesmo nome
    const [categorias] = await conexoesBanco.query(
      `SELECT id, tipo
         FROM categorias
        WHERE nome = ? AND (usuario_id IS NULL OR usuario_id = ?)
        ORDER BY usuario_id IS NULL
        LIMIT 1`,
      [dados.categoria, usuarioId]
    );
    if (categorias.length === 0) {
      return resposta.status(400).json({ erro: 'Categoria não encontrada.' });
    }
    if (categorias[0].tipo !== dados.tipo) {
      return resposta.status(400).json({ erro: 'O tipo precisa corresponder ao tipo da categoria.' });
    }

    const finalidade = descobrirFinalidade(dados.tipo, dados.categoria);

    conexao = await conexoesBanco.getConnection();
    await conexao.beginTransaction();

    let cartao = null;
    if (dados.meioPagamento === 'Cartao_Credito') {
      const [cartoes] = await conexao.query('SELECT id, dia_fechamento, dia_vencimento, limite_total, ativo FROM cartoes_credito WHERE id = ? AND usuario_id = ? FOR UPDATE', [cartaoId, usuarioId]);
      if (!cartoes.length || !cartoes[0].ativo) throw new Error('Cartão não encontrado ou inativo.');
      cartao = cartoes[0];
      const [limiteAtual] = await conexao.query(`SELECT COALESCE(SUM(GREATEST(COALESCE(total_fatura.total, 0) - COALESCE(total_pago.pago, 0), 0)), 0) AS utilizado
        FROM faturas_cartao f
        LEFT JOIN (SELECT i.fatura_id, i.usuario_id, SUM(i.valor) AS total FROM itens_fatura_cartao i JOIN faturas_cartao f2 ON f2.id = i.fatura_id AND f2.usuario_id = i.usuario_id WHERE i.tipo_item <> 'Assinatura' OR f2.data_vencimento <= (CURRENT_DATE + INTERVAL '1 month') GROUP BY i.fatura_id, i.usuario_id) total_fatura ON total_fatura.fatura_id = f.id AND total_fatura.usuario_id = f.usuario_id
        LEFT JOIN (SELECT fatura_id, usuario_id, SUM(valor) AS pago FROM pagamentos_fatura GROUP BY fatura_id, usuario_id) total_pago ON total_pago.fatura_id = f.id AND total_pago.usuario_id = f.usuario_id
        WHERE f.cartao_id = ? AND f.usuario_id = ? AND f.status <> 'Paga'`, [cartaoId, usuarioId]);
      const valorQueComprometeLimite = dados.formaPagamento === 'Fixo' ? ocorrencias[0].valor : dados.valor;
      if (Number(limiteAtual[0].utilizado) + Number(valorQueComprometeLimite) > Number(cartao.limite_total) + 0.001) throw new Error('O lançamento ultrapassa o limite total cadastrado para este cartão.');
    }
    let conta = null;
    if (precisaConta) {
      const [contas] = await conexao.query('SELECT id, saldo_inicial FROM contas_bancarias WHERE id = ? AND usuario_id = ? AND ativa = TRUE FOR UPDATE', [contaId, usuarioId]);
      if (!contas.length) throw new Error('Conta bancária não encontrada ou inativa.');
      conta = contas[0];
      if (dados.jaPago) {
        const [movimentos] = await conexao.query(`SELECT COALESCE(SUM(CASE WHEN tipo IN ('Entrada_Credito', 'Entrada_Lancamento', 'Ajuste_Entrada') THEN valor WHEN tipo IN ('Saida_Fatura', 'Saida_Lancamento', 'Ajuste_Saida') THEN -valor ELSE 0 END), 0) AS saldo_movimentado FROM movimentacoes_conta WHERE conta_id = ? AND usuario_id = ?`, [contaId, usuarioId]);
        if (Number(conta.saldo_inicial) + Number(movimentos[0].saldo_movimentado) + 0.001 < ocorrencias[0].valor) throw new Error('A conta selecionada não possui saldo suficiente.');
      }
    }
    const idsInseridos = [];
    for (const [indice, ocorrencia] of ocorrencias.entries()) {
      const [resultado] = await conexao.query(
        `INSERT INTO lancamentos
           (usuario_id, categoria_id, chave_requisicao, data_movimentacao, descricao, valor,
            tipo, finalidade, forma_pagamento, meio_pagamento, parcela_numero, parcela_total, serie_codigo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          usuarioId,
          categorias[0].id,
          chaveDaLinha(indice),
          ocorrencia.data,
          dados.descricao,
          ocorrencia.valor,
          dados.tipo,
          finalidade,
          dados.formaPagamento,
          dados.meioPagamento,
          ocorrencia.parcelaNumero,
          ocorrencia.parcelaTotal,
          serieCodigo,
        ]
      );
      idsInseridos.push(resultado.insertId);
      if (cartao) {
        const faturaId = await obterFaturaDaCompra(conexao, usuarioId, cartao, ocorrencia.data);
        await conexao.query(`INSERT INTO itens_fatura_cartao (usuario_id, fatura_id, lancamento_id, tipo_item, descricao, valor, principal, encargos, parcela_numero, parcela_total)
          VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`, [usuarioId, faturaId, resultado.insertId, dados.formaPagamento === 'Fixo' ? 'Assinatura' : 'Compra', dados.descricao, ocorrencia.valor, ocorrencia.valor, ocorrencia.parcelaNumero, ocorrencia.parcelaTotal]);
      }
    }

    // Pix, dinheiro, débito e transferência são baixados automaticamente em lançamentos únicos.
    // Crédito, Pix no crédito, boleto e séries continuam pendentes até o pagamento ser registrado.
    if (!ehSerie && (dados.tipo === 'Entrada' || dados.jaPago)) {
      const chavePagamento = dados.chaveRequisicao
        ? createHash('sha256').update(`PAGAMENTO-INICIAL:${dados.chaveRequisicao}`).digest('hex')
        : randomBytes(32).toString('hex');

      await conexao.query(
        `INSERT INTO pagamentos_lancamento
           (lancamento_id, usuario_id, conta_id, chave_requisicao, data_pagamento, valor, meio_pagamento)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [idsInseridos[0], usuarioId, contaId, chavePagamento, dados.data, ocorrencias[0].valor, dados.tipo === 'Entrada' ? 'Nao_Informado' : dados.meioPagamento]
      );
      const [pagamentoInicial] = await conexao.query('SELECT id FROM pagamentos_lancamento WHERE usuario_id = ? AND chave_requisicao = ?', [usuarioId, chavePagamento]);
      await conexao.query(`INSERT INTO movimentacoes_conta (usuario_id, conta_id, pagamento_lancamento_id, tipo, descricao, valor, data_movimentacao)
        VALUES (?, ?, ?, ?, ?, ?, ?)`, [usuarioId, contaId, pagamentoInicial[0].id, dados.tipo === 'Entrada' ? 'Entrada_Lancamento' : 'Saida_Lancamento', dados.descricao, ocorrencias[0].valor, dados.data]);
    }

    for (const [indice, lancamentoId] of idsInseridos.entries()) {
      // Tags acompanham todas as ocorrências da série; divisões são do lançamento único.
      await salvarDetalhesEtags(
        conexao,
        lancamentoId,
        usuarioId,
        !ehSerie && indice === 0 ? splits : [],
        tags,
        ocorrencias[indice].valor,
        dados.tipo
      );
    }

    await conexao.commit();

    const [primeiros] = await conexoesBanco.query(`SELECT ${COLUNAS} FROM lancamentos WHERE id = ?`, [
      idsInseridos[0],
    ]);
    resposta.status(201).json({ ...paraFrontend(primeiros[0]), quantidade: ocorrencias.length });
  } catch (erroBanco) {
    if (conexao) await conexao.rollback().catch(() => {});

    // Mesma chave enviada duas vezes (clique duplo, nova tentativa): devolve o que já foi salvo
    if (erroBanco.code === '23505' && dados.chaveRequisicao) {
      const [existentes] = await conexoesBanco.query(
        `SELECT ${COLUNAS} FROM lancamentos WHERE usuario_id = ? AND chave_requisicao = ?`,
        [usuarioId, chaveDaLinha(0)]
      );
      if (existentes.length > 0) {
        return resposta.status(200).json({ ...paraFrontend(existentes[0]), quantidade: ocorrencias.length });
      }
    }
    if (/Conta bancária não encontrada|saldo suficiente|Cartão não encontrado|fatura já fechada|limite total|Categoria inválida|soma das divisões|Confira categoria|tags não existem|Splits e tags|até 30 divisões|Lista de tags/.test(erroBanco.message)) {
      return resposta.status(400).json({ erro: erroBanco.message });
    }
    // Regras do banco (triggers) viram erro 400 com a mensagem do próprio banco
    if (erroBanco.code === 'P0001') {
      return resposta.status(400).json({ erro: erroBanco.message });
    }
    console.error('Erro ao salvar lançamento:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível salvar o lançamento.' });
  } finally {
    if (conexao) conexao.release();
  }
});

// PUT /api/lancamentos/:id - atualiza dados e substitui divisões/tags em uma única transação.
rotasLancamentos.put('/:id', async (requisicao, resposta) => {
  const id = Number(requisicao.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return resposta.status(400).json({ erro: 'Lançamento inválido.' });
  const { erro, dados } = validarLancamento({ ...requisicao.body, formaPagamento: 'Unico' });
  if (erro) return resposta.status(400).json({ erro });
  const splits = requisicao.body?.splits ?? [];
  const tags = requisicao.body?.tags ?? [];
  const erroDetalhes = validarEstruturaDetalhada(splits, tags);
  if (erroDetalhes) return resposta.status(400).json({ erro: erroDetalhes });
  let conexao;
  try {
    conexao = await conexoesBanco.getConnection();
    await conexao.beginTransaction();
    const [atuais] = await conexao.query(
      'SELECT id, valor, tipo, forma_pagamento, categoria_id, finalidade, meio_pagamento, EXISTS(SELECT 1 FROM itens_fatura_cartao i WHERE i.lancamento_id = lancamentos.id AND i.usuario_id = lancamentos.usuario_id) AS vinculado_fatura FROM lancamentos WHERE id = ? AND usuario_id = ? FOR UPDATE',
      [id, requisicao.usuarioId]
    );
    if (!atuais.length) { await conexao.rollback(); return resposta.status(404).json({ erro: 'Lançamento não encontrado.' }); }
    if (atuais[0].vinculado_fatura) { await conexao.rollback(); return resposta.status(400).json({ erro: 'Este lançamento está vinculado a uma fatura e não pode ser editado por esta tela.' }); }
    if (atuais[0].forma_pagamento !== 'Unico') { await conexao.rollback(); return resposta.status(400).json({ erro: 'Edição de parcelas e lançamentos fixos não está disponível. Edite somente lançamentos únicos.' }); }
    if (!['Despesa_Comum', 'Receita'].includes(atuais[0].finalidade)) {
      await conexao.rollback();
      return resposta.status(400).json({ erro: 'Lançamentos vinculados à reserva, metas ou dívidas não podem ser editados por esta tela.' });
    }
    if (dados.tipo !== atuais[0].tipo) {
      await conexao.rollback();
      return resposta.status(400).json({ erro: 'O tipo e a categoria histórica não podem ser alterados.' });
    }
    const [pagamentos] = await conexao.query('SELECT COALESCE(SUM(valor), 0) AS total, COUNT(*) AS quantidade FROM pagamentos_lancamento WHERE lancamento_id = ? AND usuario_id = ?', [id, requisicao.usuarioId]);
    if (Number(pagamentos[0].total) > dados.valor + 0.000001) { await conexao.rollback(); return resposta.status(400).json({ erro: 'O novo valor não pode ser menor que o total já pago.' }); }
    if (Number(pagamentos[0].quantidade) > 0 && dados.meioPagamento !== atuais[0].meio_pagamento) {
      await conexao.rollback();
      return resposta.status(400).json({ erro: 'O meio de pagamento não pode ser alterado depois que existem pagamentos registrados.' });
    }
    const [categorias] = await conexao.query(`SELECT id, tipo FROM categorias WHERE nome = ? AND (usuario_id IS NULL OR usuario_id = ?) ORDER BY usuario_id IS NULL LIMIT 1`, [dados.categoria, requisicao.usuarioId]);
    if (!categorias.length || categorias[0].tipo !== dados.tipo) { await conexao.rollback(); return resposta.status(400).json({ erro: 'Categoria inválida para o tipo informado.' }); }
    if (Number(categorias[0].id) !== Number(atuais[0].categoria_id)) { await conexao.rollback(); return resposta.status(400).json({ erro: 'A categoria principal é histórica e não pode ser alterada neste lançamento.' }); }
    await conexao.query(`UPDATE lancamentos SET data_movimentacao = ?, descricao = ?, valor = ?, tipo = ?, finalidade = ?, meio_pagamento = ?, valor_pago = ?, status_baixa = ? WHERE id = ? AND usuario_id = ?`, [dados.data, dados.descricao, dados.valor, dados.tipo, descobrirFinalidade(dados.tipo, dados.categoria), dados.meioPagamento, Number(pagamentos[0].total), Number(pagamentos[0].total) <= 0 ? 'Pendente' : Number(pagamentos[0].total) >= dados.valor - 0.000001 ? 'Pago' : 'Parcial', id, requisicao.usuarioId]);
    await conexao.query('DELETE FROM lancamentos_detalhes WHERE lancamento_id = ? AND usuario_id = ?', [id, requisicao.usuarioId]);
    await conexao.query('DELETE FROM lancamentos_tags WHERE lancamento_id = ? AND usuario_id = ?', [id, requisicao.usuarioId]);
    await salvarDetalhesEtags(conexao, id, requisicao.usuarioId, splits, tags, dados.valor, dados.tipo);
    await conexao.commit();
    const [linhas] = await conexoesBanco.query(`SELECT ${COLUNAS} FROM lancamentos WHERE id = ? AND usuario_id = ?`, [id, requisicao.usuarioId]);
    resposta.json(paraFrontend(linhas[0]));
  } catch (erroBanco) {
    if (conexao) await conexao.rollback().catch(() => {});
    if (/Categoria inválida|soma das divisões|Confira categoria|tags não existem|Splits e tags|até 30 divisões|Lista de tags/.test(erroBanco.message)) return resposta.status(400).json({ erro: erroBanco.message });
    console.error('Erro ao atualizar lançamento:', erroBanco.message);
    resposta.status(500).json({ erro: 'Não foi possível atualizar o lançamento.' });
  } finally { if (conexao) conexao.release(); }
});


// DELETE /api/lancamentos/:id - remove somente um lançamento sem pagamentos ou vínculos protegidos.
// Em séries, a exclusão afeta apenas a ocorrência selecionada.
rotasLancamentos.delete('/:id', async (requisicao, resposta) => {
  const id = Number(requisicao.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return resposta.status(400).json({ erro: 'Lançamento inválido.' });

  let conexao;
  try {
    conexao = await conexoesBanco.getConnection();
    await conexao.beginTransaction();

    const [atuais] = await conexao.query(
      'SELECT id, finalidade, EXISTS(SELECT 1 FROM itens_fatura_cartao i WHERE i.lancamento_id = lancamentos.id AND i.usuario_id = lancamentos.usuario_id) AS vinculado_fatura FROM lancamentos WHERE id = ? AND usuario_id = ? FOR UPDATE',
      [id, requisicao.usuarioId]
    );
    if (!atuais.length) {
      await conexao.rollback();
      return resposta.status(404).json({ erro: 'Lançamento não encontrado.' });
    }

    if (atuais[0].vinculado_fatura) {
      await conexao.rollback();
      return resposta.status(409).json({ erro: 'Este lançamento está vinculado a uma fatura de cartão e não pode ser excluído.' });
    }

    if (!['Despesa_Comum', 'Receita'].includes(atuais[0].finalidade)) {
      await conexao.rollback();
      return resposta.status(409).json({ erro: 'Este lançamento está vinculado à reserva, a uma meta ou a uma dívida e não pode ser excluído por esta tela.' });
    }

    const [pagamentos] = await conexao.query(
      'SELECT COUNT(*) AS quantidade FROM pagamentos_lancamento WHERE lancamento_id = ? AND usuario_id = ?',
      [id, requisicao.usuarioId]
    );
    if (Number(pagamentos[0].quantidade) > 0) {
      await conexao.rollback();
      return resposta.status(409).json({ erro: 'Este lançamento possui pagamentos registrados. Para preservar o histórico financeiro, não é possível excluí-lo.' });
    }

    await conexao.query(
      'DELETE FROM lancamentos WHERE id = ? AND usuario_id = ?',
      [id, requisicao.usuarioId]
    );
    await conexao.commit();
    resposta.json({ mensagem: 'Lançamento excluído com sucesso.' });
  } catch (erro) {
    if (conexao) await conexao.rollback().catch(() => {});
    console.error('Erro ao excluir lançamento:', erro.message);
    resposta.status(500).json({ erro: 'Não foi possível excluir o lançamento.' });
  } finally {
    if (conexao) conexao.release();
  }
});
