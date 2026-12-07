import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { conexoesBanco } from '../db.js';

export const rotasFinanceiro = Router();
const dinheiro = (valor) => Number(Number(valor).toFixed(2));
const dataHoje = () => {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bahia', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const valores = Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
  return `${valores.year}-${valores.month}-${valores.day}`;
};
const dataValida = (valor) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(valor))) return false;
  const [ano, mes, dia] = String(valor).split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
};

function dataFatura(dataCompra, diaFechamento, diaVencimento) {
  const [ano, mes, dia] = dataCompra.split('-').map(Number);
  const fechamentoEsteMes = new Date(Date.UTC(ano, mes - 1, Math.min(diaFechamento, new Date(Date.UTC(ano, mes, 0)).getUTCDate())));
  const compra = new Date(Date.UTC(ano, mes - 1, dia));
  const mesVencimento = compra <= fechamentoEsteMes ? 1 : 2;
  const base = new Date(Date.UTC(ano, mes - 1 + mesVencimento, 1));
  const ultimoDia = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate();
  return `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(diaVencimento, ultimoDia)).padStart(2, '0')}`;
}
async function obterOuCriarFatura(conexao, usuarioId, cartao, dataCompra) {
  const vencimento = dataFatura(dataCompra, cartao.dia_fechamento, cartao.dia_vencimento);
  const [existentes] = await conexao.query(`SELECT id, status, TO_CHAR(data_fechamento, 'YYYY-MM-DD') AS data_fechamento FROM faturas_cartao WHERE cartao_id = ? AND usuario_id = ? AND data_vencimento = ? FOR UPDATE`, [cartao.id, usuarioId, vencimento]);
  if (existentes.length) {
    if (existentes[0].status !== 'Aberta' || String(existentes[0].data_fechamento).slice(0, 10) < dataHoje()) throw new Error('A fatura correspondente já foi fechada. Verifique a data da operação.');
    return existentes[0].id;
  }
  const [ano, mes] = vencimento.split('-').map(Number);
  const mesFechamento = new Date(Date.UTC(ano, mes - 2, 1));
  const ultimoDia = new Date(Date.UTC(mesFechamento.getUTCFullYear(), mesFechamento.getUTCMonth() + 1, 0)).getUTCDate();
  const dataFechamento = `${mesFechamento.getUTCFullYear()}-${String(mesFechamento.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(cartao.dia_fechamento, ultimoDia)).padStart(2, '0')}`;
  if (dataFechamento < dataHoje()) throw new Error('A data da operação pertence a uma fatura já fechada.');
  const [resultado] = await conexao.query("INSERT INTO faturas_cartao (cartao_id, usuario_id, data_vencimento, data_fechamento, status) VALUES (?, ?, ?, ?, 'Aberta')", [cartao.id, usuarioId, vencimento, dataFechamento]);
  return resultado.insertId;
}

rotasFinanceiro.get('/', async (req, res) => {
  try {
    const [contas] = await conexoesBanco.query(`SELECT c.id, c.nome, c.instituicao, c.saldo_inicial, c.ativa,
      c.saldo_inicial + COALESCE(SUM(CASE WHEN m.tipo IN ('Entrada_Credito', 'Entrada_Lancamento', 'Ajuste_Entrada') THEN m.valor WHEN m.tipo IN ('Saida_Fatura', 'Saida_Lancamento', 'Ajuste_Saida') THEN -m.valor ELSE 0 END), 0) AS saldo_atual
      FROM contas_bancarias c LEFT JOIN movimentacoes_conta m ON m.conta_id = c.id AND m.usuario_id = c.usuario_id
      WHERE c.usuario_id = ? GROUP BY c.id ORDER BY c.nome`, [req.usuarioId]);
    const [cartoes] = await conexoesBanco.query(`SELECT c.id, c.nome, c.instituicao, c.limite_total, c.dia_fechamento, c.dia_vencimento, c.ativo,
      COALESCE((SELECT SUM(GREATEST(COALESCE(total_fatura.total, 0) - COALESCE(total_pago.pago, 0), 0)) FROM faturas_cartao f
        LEFT JOIN (SELECT i.fatura_id, i.usuario_id, SUM(i.valor) AS total FROM itens_fatura_cartao i JOIN faturas_cartao f2 ON f2.id = i.fatura_id AND f2.usuario_id = i.usuario_id WHERE i.tipo_item <> 'Assinatura' OR f2.data_vencimento <= (CURRENT_DATE + INTERVAL '1 month') GROUP BY i.fatura_id, i.usuario_id) total_fatura ON total_fatura.fatura_id = f.id AND total_fatura.usuario_id = f.usuario_id
        LEFT JOIN (SELECT fatura_id, usuario_id, SUM(valor) AS pago FROM pagamentos_fatura GROUP BY fatura_id, usuario_id) total_pago ON total_pago.fatura_id = f.id AND total_pago.usuario_id = f.usuario_id
        WHERE f.cartao_id = c.id AND f.usuario_id = c.usuario_id AND f.status <> 'Paga'), 0) AS valor_em_aberto
      FROM cartoes_credito c WHERE c.usuario_id = ? ORDER BY c.nome`, [req.usuarioId]);
    const [faturas] = await conexoesBanco.query(`SELECT f.id, f.cartao_id AS "cartaoId", c.nome AS cartao,
      TO_CHAR(f.data_vencimento, 'YYYY-MM-DD') AS vencimento,
      CASE WHEN f.status = 'Paga' THEN 'Paga'
           WHEN f.data_fechamento < CURRENT_DATE AND
             COALESCE((SELECT SUM(i2.valor) FROM itens_fatura_cartao i2 WHERE i2.fatura_id = f.id AND i2.usuario_id = f.usuario_id), 0) <=
             COALESCE((SELECT SUM(p2.valor) FROM pagamentos_fatura p2 WHERE p2.fatura_id = f.id AND p2.usuario_id = f.usuario_id), 0) THEN 'Paga'
           WHEN f.data_vencimento < CURRENT_DATE THEN 'Atrasada'
           WHEN f.data_fechamento < CURRENT_DATE THEN 'Fechada' ELSE f.status::text END AS status,
      COALESCE((SELECT SUM(i.valor) FROM itens_fatura_cartao i WHERE i.fatura_id = f.id AND i.usuario_id = f.usuario_id), 0) AS total,
      COALESCE((SELECT SUM(p.valor) FROM pagamentos_fatura p WHERE p.fatura_id = f.id AND p.usuario_id = f.usuario_id), 0) AS "totalPago"
      FROM faturas_cartao f JOIN cartoes_credito c ON c.id = f.cartao_id AND c.usuario_id = f.usuario_id
      WHERE f.usuario_id = ? ORDER BY f.data_vencimento DESC, f.id DESC LIMIT 100`, [req.usuarioId]);
    res.json({ contas: contas.map(x => ({ ...x, saldoInicial: dinheiro(x.saldo_inicial), saldoAtual: dinheiro(x.saldo_atual) })),
      cartoes: cartoes.map(x => ({ ...x, limiteTotal: dinheiro(x.limite_total), valorEmAberto: dinheiro(x.valor_em_aberto) })),
      faturas: faturas.map(x => ({ ...x, total: dinheiro(x.total), totalPago: dinheiro(x.totalPago), saldo: dinheiro(x.total - x.totalPago) })) });
  } catch (erro) { console.error('Erro ao carregar financeiro:', erro.message); res.status(500).json({ erro: 'Não foi possível carregar contas e cartões.' }); }
});

rotasFinanceiro.get('/faturas/:id/itens', async (req, res) => {
  const faturaId = Number(req.params.id);
  if (!Number.isSafeInteger(faturaId) || faturaId <= 0) return res.status(400).json({ erro: 'Fatura inválida.' });
  try {
    const [itens] = await conexoesBanco.query(`SELECT i.id, i.tipo_item AS tipo,
        i.descricao, i.valor, i.parcela_numero AS "parcelaNumero",
        i.parcela_total AS "parcelaTotal",
        COALESCE(TO_CHAR(l.data_movimentacao, 'YYYY-MM-DD'), TO_CHAR(o.data_operacao, 'YYYY-MM-DD')) AS data
      FROM itens_fatura_cartao i
      JOIN faturas_cartao f ON f.id = i.fatura_id AND f.usuario_id = i.usuario_id
      LEFT JOIN lancamentos l ON l.id = i.lancamento_id AND l.usuario_id = i.usuario_id
      LEFT JOIN operacoes_pix_credito o ON o.id = i.operacao_pix_id AND o.usuario_id = i.usuario_id
      WHERE i.fatura_id = ? AND i.usuario_id = ?
      ORDER BY
        CASE WHEN i.parcela_numero IS NULL THEN 0 ELSE i.parcela_numero END,
        data, i.id`, [faturaId, req.usuarioId]);
    res.json({ itens: itens.map(item => ({ ...item, valor: dinheiro(item.valor) })) });
  } catch (erro) {
    console.error('Erro ao carregar itens da fatura:', erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar os itens desta fatura.' });
  }
});

rotasFinanceiro.post('/contas', async (req, res) => {
  const nome = String(req.body?.nome ?? '').trim();
  const instituicao = String(req.body?.instituicao ?? '').trim();
  const saldo = Number(req.body?.saldoInicial ?? 0);
  if (!nome || nome.length > 80 || instituicao.length > 80 || !Number.isFinite(saldo) || saldo < 0) return res.status(400).json({ erro: 'Informe nome, instituição e saldo inicial válido.' });
  try {
    const [r] = await conexoesBanco.query('INSERT INTO contas_bancarias (usuario_id, nome, instituicao, saldo_inicial) VALUES (?, ?, ?, ?)', [req.usuarioId, nome, instituicao || null, dinheiro(saldo)]);
    res.status(201).json({ id: r.insertId, nome, instituicao, saldoInicial: dinheiro(saldo), saldoAtual: dinheiro(saldo) });
  } catch (erro) { console.error(erro.message); res.status(500).json({ erro: 'Não foi possível cadastrar a conta.' }); }
});

rotasFinanceiro.post('/cartoes', async (req, res) => {
  const nome = String(req.body?.nome ?? '').trim(); const instituicao = String(req.body?.instituicao ?? '').trim();
  const limite = Number(req.body?.limiteTotal); const fechamento = Number(req.body?.diaFechamento); const vencimento = Number(req.body?.diaVencimento);
  if (!nome || nome.length > 80 || instituicao.length > 80 || !Number.isFinite(limite) || limite <= 0 || !Number.isInteger(fechamento) || fechamento < 1 || fechamento > 31 || !Number.isInteger(vencimento) || vencimento < 1 || vencimento > 31) return res.status(400).json({ erro: 'Confira nome, limite e dias de fechamento e vencimento. Os dias precisam ser diferentes.' });
  try { const [r] = await conexoesBanco.query('INSERT INTO cartoes_credito (usuario_id, nome, instituicao, limite_total, dia_fechamento, dia_vencimento) VALUES (?, ?, ?, ?, ?, ?)', [req.usuarioId, nome, instituicao || null, dinheiro(limite), fechamento, vencimento]); res.status(201).json({ id: r.insertId, nome, instituicao, limiteTotal: dinheiro(limite), diaFechamento: fechamento, diaVencimento: vencimento }); }
  catch (erro) { console.error(erro.message); res.status(500).json({ erro: 'Não foi possível cadastrar o cartão.' }); }
});

rotasFinanceiro.post('/pix-credito', async (req, res) => {
  const contaId = Number(req.body?.contaId); const cartaoId = Number(req.body?.cartaoId);
  const valorTransferido = Number(req.body?.valorTransferido); const valorFatura = Number(req.body?.valorFatura);
  const data = req.body?.data || dataHoje(); const descricao = String(req.body?.descricao ?? 'Pix no crédito').trim(); const chaveRequisicao = String(req.body?.chaveRequisicao ?? '');
  if (!Number.isSafeInteger(contaId) || contaId <= 0 || !Number.isSafeInteger(cartaoId) || cartaoId <= 0 || !Number.isFinite(valorTransferido) || valorTransferido <= 0 || !Number.isFinite(valorFatura) || valorFatura < valorTransferido || !dataValida(data) || descricao.length > 150 || !/^[a-fA-F0-9]{32,64}$/.test(chaveRequisicao)) return res.status(400).json({ erro: 'Confira conta, cartão, valores, data e descrição. O valor cobrado não pode ser menor que o transferido.' });
  let conexao;
  try {
    conexao = await conexoesBanco.getConnection(); await conexao.beginTransaction();
    const [[conta]] = await conexao.query('SELECT id FROM contas_bancarias WHERE id = ? AND usuario_id = ? AND ativa = TRUE FOR UPDATE', [contaId, req.usuarioId]);
    const [[cartao]] = await conexao.query('SELECT id, dia_fechamento, dia_vencimento, ativo FROM cartoes_credito WHERE id = ? AND usuario_id = ? FOR UPDATE', [cartaoId, req.usuarioId]);
    if (!conta || !cartao || !cartao.ativo) throw new Error('Conta ou cartão não encontrado ou inativo.');
    const [[operacaoExistente]] = await conexao.query('SELECT id, conta_id, cartao_id, fatura_id, valor_transferido, valor_cobrado, encargos FROM operacoes_pix_credito WHERE usuario_id = ? AND chave_requisicao = ?', [req.usuarioId, chaveRequisicao]);
    if (operacaoExistente) {
      await conexao.commit();
      if (Number(operacaoExistente.conta_id) !== contaId || Number(operacaoExistente.cartao_id) !== cartaoId || Math.abs(Number(operacaoExistente.valor_transferido) - valorTransferido) > 0.001 || Math.abs(Number(operacaoExistente.valor_cobrado) - valorFatura) > 0.001) return res.status(409).json({ erro: 'A chave de requisição já foi usada em outra operação.' });
      return res.status(200).json({ mensagem: 'Esta operação já havia sido registrada.', id: operacaoExistente.id, faturaId: operacaoExistente.fatura_id, valorTransferido: dinheiro(operacaoExistente.valor_transferido), valorFatura: dinheiro(operacaoExistente.valor_cobrado), encargos: dinheiro(operacaoExistente.encargos), repetido: true });
    }
    const [[limiteAtual]] = await conexao.query(`SELECT COALESCE(SUM(GREATEST(COALESCE(total_fatura.total, 0) - COALESCE(total_pago.pago, 0), 0)), 0) AS utilizado
      FROM faturas_cartao f
      LEFT JOIN (SELECT i.fatura_id, i.usuario_id, SUM(i.valor) AS total FROM itens_fatura_cartao i JOIN faturas_cartao f2 ON f2.id = i.fatura_id AND f2.usuario_id = i.usuario_id WHERE i.tipo_item <> 'Assinatura' OR f2.data_vencimento <= (CURRENT_DATE + INTERVAL '1 month') GROUP BY i.fatura_id, i.usuario_id) total_fatura ON total_fatura.fatura_id = f.id AND total_fatura.usuario_id = f.usuario_id
      LEFT JOIN (SELECT fatura_id, usuario_id, SUM(valor) AS pago FROM pagamentos_fatura GROUP BY fatura_id, usuario_id) total_pago ON total_pago.fatura_id = f.id AND total_pago.usuario_id = f.usuario_id
      WHERE f.cartao_id = ? AND f.usuario_id = ? AND f.status <> 'Paga'`, [cartaoId, req.usuarioId]);
    const [[limiteCartao]] = await conexao.query('SELECT limite_total FROM cartoes_credito WHERE id = ? AND usuario_id = ?', [cartaoId, req.usuarioId]);
    if (Number(limiteAtual.utilizado) + dinheiro(valorFatura) > Number(limiteCartao.limite_total) + 0.001) throw new Error('A operação ultrapassa o limite total cadastrado para este cartão.');
    const faturaId = await obterOuCriarFatura(conexao, req.usuarioId, cartao, data);
    const encargos = dinheiro(valorFatura - valorTransferido);
    const chave = chaveRequisicao;
    const [op] = await conexao.query(`INSERT INTO operacoes_pix_credito (usuario_id, conta_id, cartao_id, fatura_id, chave_requisicao, data_operacao, descricao, valor_transferido, valor_cobrado, encargos)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [req.usuarioId, contaId, cartaoId, faturaId, chave, data, descricao, dinheiro(valorTransferido), dinheiro(valorFatura), encargos]);
    // O principal do Pix no credito e uma entrada de dinheiro emprestado, nao uma despesa.
    await conexao.query(`INSERT INTO itens_fatura_cartao (usuario_id, fatura_id, operacao_pix_id, tipo_item, descricao, valor, principal, encargos)
      VALUES (?, ?, ?, 'Pix_Credito', ?, ?, ?, 0)`, [req.usuarioId, faturaId, op.insertId, descricao, dinheiro(valorTransferido), dinheiro(valorTransferido)]);

    // Juros/tarifas sao uma despesa real e aparecem nos relatorios, sem classificar o principal como consumo.
    if (encargos > 0) {
      const [categorias] = await conexao.query(`SELECT c.id FROM categorias c WHERE c.nome = 'Encargos financeiros' AND c.tipo = 'Saida'
        AND (c.usuario_id IS NULL OR c.usuario_id = ?) ORDER BY c.usuario_id IS NULL LIMIT 1`, [req.usuarioId]);
      let categoriaId;
      if (categorias.length) categoriaId = categorias[0].id;
      else {
        const [grupos] = await conexao.query("SELECT id FROM grupos_financeiros WHERE nome = 'Futuro' LIMIT 1");
        if (!grupos.length) throw new Error('Grupo financeiro para encargos não encontrado.');
        const [categoriaCriada] = await conexao.query("INSERT INTO categorias (usuario_id, grupo_id, nome, tipo) VALUES (?, ?, 'Encargos financeiros', 'Saida')", [req.usuarioId, grupos[0].id]);
        categoriaId = categoriaCriada.insertId;
      }
      const [lancamentoEncargo] = await conexao.query(`INSERT INTO lancamentos
        (usuario_id, categoria_id, data_movimentacao, descricao, valor, tipo, finalidade, forma_pagamento, meio_pagamento)
        VALUES (?, ?, ?, ?, ?, 'Saida', 'Despesa_Comum', 'Unico', 'Cartao_Credito')`,
        [req.usuarioId, categoriaId, data, `Encargos do Pix no crédito: ${descricao}`, encargos]);
      await conexao.query(`INSERT INTO itens_fatura_cartao (usuario_id, fatura_id, lancamento_id, tipo_item, descricao, valor, principal, encargos)
        VALUES (?, ?, ?, 'Encargo', ?, ?, 0, ?)`, [req.usuarioId, faturaId, lancamentoEncargo.insertId, `Encargos: ${descricao}`, encargos, encargos]);
    }

    await conexao.query(`INSERT INTO movimentacoes_conta (usuario_id, conta_id, operacao_pix_id, tipo, descricao, valor, data_movimentacao)
      VALUES (?, ?, ?, 'Entrada_Credito', ?, ?, ?)`, [req.usuarioId, contaId, op.insertId, descricao, dinheiro(valorTransferido), data]);
    await conexao.commit(); res.status(201).json({ mensagem: 'Pix no crédito registrado. O valor recebido não foi classificado como renda.', id: op.insertId, faturaId, valorTransferido: dinheiro(valorTransferido), valorFatura: dinheiro(valorFatura), encargos });
  } catch (erro) { if (conexao) await conexao.rollback().catch(() => {}); if (erro.message.includes('não encontrado') || erro.message.includes('fechada') || erro.message.includes('limite') || erro.message.includes('Grupo financeiro')) return res.status(400).json({ erro: erro.message }); console.error('Erro ao registrar Pix no crédito:', erro.message); res.status(500).json({ erro: 'Não foi possível registrar o Pix no crédito.' }); }
  finally { if (conexao) conexao.release(); }
});

rotasFinanceiro.post('/faturas/:id/fechar', async (req, res) => {
  const id = Number(req.params.id); if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ erro: 'Fatura inválida.' });
  let conexao;
  try {
    conexao = await conexoesBanco.getConnection(); await conexao.beginTransaction();
    const [[fatura]] = await conexao.query("SELECT id, status FROM faturas_cartao WHERE id = ? AND usuario_id = ? FOR UPDATE", [id, req.usuarioId]);
    if (!fatura || fatura.status !== 'Aberta') { await conexao.rollback(); return res.status(409).json({ erro: 'Fatura não encontrada ou já fechada.' }); }
    const [[totais]] = await conexao.query(`SELECT COALESCE((SELECT SUM(valor) FROM itens_fatura_cartao WHERE fatura_id = ? AND usuario_id = ?), 0) AS total,
      COALESCE((SELECT SUM(valor) FROM pagamentos_fatura WHERE fatura_id = ? AND usuario_id = ?), 0) AS pago`, [id, req.usuarioId, id, req.usuarioId]);
    const status = Number(totais.pago) + 0.001 >= Number(totais.total) ? 'Paga' : 'Fechada';
    await conexao.query('UPDATE faturas_cartao SET status = ? WHERE id = ? AND usuario_id = ?', [status, id, req.usuarioId]);
    await conexao.commit(); res.json({ mensagem: status === 'Paga' ? 'Fatura fechada e quitada.' : 'Fatura fechada.' });
  } catch (erro) { if (conexao) await conexao.rollback().catch(() => {}); console.error(erro.message); res.status(500).json({ erro: 'Não foi possível fechar a fatura.' }); }
  finally { if (conexao) conexao.release(); }
});

rotasFinanceiro.post('/faturas/:id/pagar', async (req, res) => {
  const faturaId = Number(req.params.id); const contaId = Number(req.body?.contaId); const valor = Number(req.body?.valor); const data = req.body?.data || dataHoje(); const chaveRequisicao = String(req.body?.chaveRequisicao ?? '');
  if (!Number.isSafeInteger(faturaId) || faturaId <= 0 || !Number.isSafeInteger(contaId) || contaId <= 0 || !Number.isFinite(valor) || valor <= 0 || !dataValida(data) || !/^[a-fA-F0-9]{32,64}$/.test(chaveRequisicao)) return res.status(400).json({ erro: 'Informe fatura, conta, valor, data e chave válidos.' });
  let conexao;
  try { conexao = await conexoesBanco.getConnection(); await conexao.beginTransaction();
    const [[fatura]] = await conexao.query(`SELECT id, status, TO_CHAR(data_vencimento, 'YYYY-MM-DD') AS data_vencimento, TO_CHAR(data_fechamento, 'YYYY-MM-DD') AS data_fechamento FROM faturas_cartao WHERE id = ? AND usuario_id = ? FOR UPDATE`, [faturaId, req.usuarioId]);
    const [[pagamentoExistente]] = await conexao.query(
      'SELECT id, fatura_id, valor FROM pagamentos_fatura WHERE usuario_id = ? AND chave_requisicao = ?',
      [req.usuarioId, chaveRequisicao]
    );
    if (pagamentoExistente) {
      await conexao.commit();
      if (Number(pagamentoExistente.fatura_id) !== faturaId ||
          Math.abs(Number(pagamentoExistente.valor) - valor) > 0.001) {
        return res.status(409).json({ erro: 'A chave de requisição já foi usada em outro pagamento.' });
      }
      return res.status(200).json({ mensagem: 'Este pagamento já havia sido registrado.', repetido: true });
    }
    const [[contaBloqueada]] = await conexao.query('SELECT id FROM contas_bancarias WHERE id = ? AND usuario_id = ? AND ativa = TRUE FOR UPDATE', [contaId, req.usuarioId]);
    const [[conta]] = await conexao.query(`SELECT c.id, c.saldo_inicial + COALESCE(SUM(CASE WHEN m.tipo IN ('Entrada_Credito', 'Entrada_Lancamento', 'Ajuste_Entrada') THEN m.valor WHEN m.tipo IN ('Saida_Fatura', 'Saida_Lancamento', 'Ajuste_Saida') THEN -m.valor ELSE 0 END), 0) AS saldo
      FROM contas_bancarias c LEFT JOIN movimentacoes_conta m ON m.conta_id = c.id AND m.usuario_id = c.usuario_id WHERE c.id = ? AND c.usuario_id = ? GROUP BY c.id`, [contaId, req.usuarioId]);
    const [[totais]] = await conexao.query(`SELECT COALESCE((SELECT SUM(valor) FROM itens_fatura_cartao WHERE fatura_id = ? AND usuario_id = ?), 0) AS total,
      COALESCE((SELECT SUM(valor) FROM pagamentos_fatura WHERE fatura_id = ? AND usuario_id = ?), 0) AS pago`, [faturaId, req.usuarioId, faturaId, req.usuarioId]);
    if (!fatura || !conta || !contaBloqueada) throw new Error('Fatura ou conta não encontrada.');
    const saldoDevedor = dinheiro(totais.total - totais.pago);
    if (saldoDevedor <= 0) throw new Error('A fatura já está integralmente paga.');
    if (valor > saldoDevedor + 0.001) throw new Error('O pagamento não pode superar o saldo restante da fatura.');
    if ((fatura.status !== 'Aberta' || String(fatura.data_fechamento).slice(0, 10) < dataHoje() || String(fatura.data_vencimento).slice(0, 10) < dataHoje()) && Math.abs(valor - saldoDevedor) > 0.001) throw new Error('Após o fechamento ou vencimento, o pagamento deve quitar integralmente o saldo restante.');
    if (Number(conta.saldo) + 0.001 < valor) throw new Error('A conta selecionada não possui saldo suficiente.');
    await conexao.query('INSERT INTO pagamentos_fatura (usuario_id, fatura_id, conta_id, chave_requisicao, data_pagamento, valor) VALUES (?, ?, ?, ?, ?, ?)', [req.usuarioId, faturaId, contaId, chaveRequisicao, data, dinheiro(valor)]);

    // Distribui o pagamento da fatura entre as compras vinculadas aos lancamentos.
    // Itens de Pix no credito nao viram despesas nem pagamentos de lancamento.
    let restanteParaCompras = dinheiro(valor);
    const [compras] = await conexao.query(`SELECT i.lancamento_id, i.valor, l.valor AS valor_lancamento,
      COALESCE((SELECT SUM(pl.valor) FROM pagamentos_lancamento pl WHERE pl.lancamento_id = l.id AND pl.usuario_id = l.usuario_id), 0) AS ja_pago
      FROM itens_fatura_cartao i JOIN lancamentos l ON l.id = i.lancamento_id AND l.usuario_id = i.usuario_id
      WHERE i.fatura_id = ? AND i.usuario_id = ? AND i.lancamento_id IS NOT NULL
      ORDER BY l.data_movimentacao, l.id FOR UPDATE`, [faturaId, req.usuarioId]);
    for (const compra of compras) {
      if (restanteParaCompras <= 0.001) break;
      const pendente = dinheiro(Number(compra.valor_lancamento) - Number(compra.ja_pago));
      const alocacao = dinheiro(Math.min(restanteParaCompras, pendente));
      if (alocacao <= 0) continue;
      await conexao.query(`INSERT INTO pagamentos_lancamento (lancamento_id, usuario_id, chave_requisicao, data_pagamento, valor, meio_pagamento)
        VALUES (?, ?, ?, ?, ?, 'Transferencia')`, [compra.lancamento_id, req.usuarioId, randomBytes(32).toString('hex'), data, alocacao]);
      restanteParaCompras = dinheiro(restanteParaCompras - alocacao);
    }

    await conexao.query(`INSERT INTO movimentacoes_conta (usuario_id, conta_id, fatura_id, tipo, descricao, valor, data_movimentacao) VALUES (?, ?, ?, 'Saida_Fatura', 'Pagamento de fatura de cartão', ?, ?)`, [req.usuarioId, contaId, faturaId, dinheiro(valor), data]);
    const novoPago = dinheiro(Number(totais.pago) + valor);
    const quitada = novoPago + 0.001 >= Number(totais.total);
    const faturaJaFechada = fatura.status !== 'Aberta' || String(fatura.data_fechamento).slice(0, 10) < dataHoje() || String(fatura.data_vencimento).slice(0, 10) < dataHoje();
    const status = quitada && faturaJaFechada ? 'Paga' : fatura.status;
    if (status === 'Paga') await conexao.query("UPDATE faturas_cartao SET status = 'Paga' WHERE id = ? AND usuario_id = ?", [faturaId, req.usuarioId]);
    await conexao.commit(); res.json({ mensagem: quitada ? (faturaJaFechada ? 'Fatura quitada.' : 'Fatura paga antecipadamente; continuará aberta até o fechamento.') : 'Pagamento parcial registrado.', status, saldoRestante: dinheiro(totais.total - novoPago) });
  } catch (erro) { if (conexao) await conexao.rollback().catch(() => {}); if (/não encontrada|Após o fechamento|vencimento|não pode|saldo suficiente|integralmente paga/.test(erro.message)) return res.status(400).json({ erro: erro.message }); console.error('Erro ao pagar fatura:', erro.message); res.status(500).json({ erro: 'Não foi possível registrar o pagamento da fatura.' }); }
  finally { if (conexao) conexao.release(); }
});
